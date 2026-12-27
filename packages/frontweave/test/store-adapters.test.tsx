import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { act, cleanup, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, defineComponent, effectScope, h, nextTick } from 'vue';
import { injectStore } from '../src/angular/index.js';
import { useStore as useReactStore } from '../src/react/index.js';
import { createStore } from '../src/store/index.js';
import type { ReadableStore, Store } from '../src/store/index.js';
import { useStore as useVueStore } from '../src/vue/index.js';

const tracked = <Value,>(initial: Value) => {
	const store = createStore(initial);
	let active = 0;
	const observed: Store<Value> = {
		get: () => store.get(),
		set: (next) => store.set(next),
		subscribe: (listener) => {
			const unsubscribe = store.subscribe(listener);
			active += 1;
			return () => {
				active -= 1;
				unsubscribe();
			};
		},
	};
	return { store: observed, active: () => active };
};

const changingOnSubscribe = (): ReadableStore<string> => {
	const store = createStore('read');
	return {
		get: () => store.get(),
		subscribe: (listener) => {
			store.set('changed before subscription');
			return store.subscribe(listener);
		},
	};
};

const Value = ({ store }: { store: ReadableStore<string> }) => <p>{useReactStore(store)}</p>;

afterEach(() => {
	cleanup();
	document.body.replaceChildren();
});

describe('React useStore', () => {
	it('renders the current value and follows changes', () => {
		const { store } = tracked('first');
		render(<Value store={store} />);
		expect(screen.getByText('first')).toBeTruthy();

		act(() => store.set('second'));

		expect(screen.getByText('second')).toBeTruthy();
	});

	it('unsubscribes on unmount', () => {
		const { store, active } = tracked('first');
		const rendered = render(
			<StrictMode>
				<Value store={store} />
			</StrictMode>,
		);
		expect(active()).toBe(1);

		rendered.unmount();

		expect(active()).toBe(0);
	});

	it('follows the new store when given another one', () => {
		const first = tracked('first');
		const second = tracked('other');
		const rendered = render(<Value store={first.store} />);

		rendered.rerender(<Value store={second.store} />);
		act(() => second.store.set('other changed'));

		expect(screen.getByText('other changed')).toBeTruthy();
		expect(first.active()).toBe(0);
	});
});

describe('Vue useStore', () => {
	const mountValue = (store: ReadableStore<string>) => {
		const element = document.body.appendChild(document.createElement('div'));
		const app = createApp(
			defineComponent({
				setup() {
					const value = useVueStore(store);
					return () => h('p', value.value);
				},
			}),
		);
		app.mount(element);
		return { app, element };
	};

	it('renders the current value and follows changes', async () => {
		const { store } = tracked('first');
		const { element } = mountValue(store);
		expect(element.textContent).toBe('first');

		store.set('second');
		await nextTick();

		expect(element.textContent).toBe('second');
	});

	it('unsubscribes when the component is unmounted', () => {
		const { store, active } = tracked('first');
		const { app } = mountValue(store);
		expect(active()).toBe(1);

		app.unmount();

		expect(active()).toBe(0);
	});

	it('unsubscribes when its effect scope is stopped, and holds the value itself', () => {
		const first = { id: 1 };
		const second = { id: 2 };
		const { store, active } = tracked(first);
		const scope = effectScope();
		const value = scope.run(() => useVueStore(store));
		expect(value?.value).toBe(first);

		store.set(second);
		expect(value?.value).toBe(second);
		scope.stop();

		expect(active()).toBe(0);
	});

	it('does not miss a change made between the read and the subscription', () => {
		const scope = effectScope();

		const value = scope.run(() => useVueStore(changingOnSubscribe()));

		expect(value?.value).toBe('changed before subscription');
		scope.stop();
	});
});

describe('Angular injectStore', () => {
	const inject = <Result,>(factory: () => Result) => {
		const injector = Injector.create({ providers: [] }) as Injector & { destroy(): void };
		return { result: runInInjectionContext(injector, factory), destroy: () => injector.destroy() };
	};

	it('returns a signal of the current value that follows changes', () => {
		const { store } = tracked('first');
		const { result, destroy } = inject(() => injectStore(store));
		expect(result()).toBe('first');

		store.set('second');

		expect(result()).toBe('second');
		destroy();
	});

	it('unsubscribes when the injection context is destroyed', () => {
		const { store, active } = tracked('first');
		const { destroy } = inject(() => injectStore(store));
		expect(active()).toBe(1);

		destroy();

		expect(active()).toBe(0);
	});

	it('does not miss a change made between the read and the subscription', () => {
		const { result, destroy } = inject(() => injectStore(changingOnSubscribe()));

		expect(result()).toBe('changed before subscription');
		destroy();
	});
});
