import { flushSync } from 'svelte';
import * as internal from 'svelte/internal/client';
import { describe, expect, it } from 'vitest';
import { createStore } from '../src/store/index.js';
import type { Store } from '../src/store/index.js';
import { createStoreValue } from '../src/svelte/index.js';
import { settle } from './support/browser.js';

const { effect_root: effectRoot, render_effect: renderEffect } = internal as unknown as {
	effect_root(effect: () => void): () => void;
	render_effect(effect: () => void): void;
};

const tracked = <Value>(initial: Value) => {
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

const observe = (read: () => string) => {
	const seen: string[] = [];
	const destroy = effectRoot(() => {
		renderEffect(() => {
			seen.push(read());
		});
	});
	flushSync();
	return { seen, destroy };
};

describe('createStoreValue', () => {
	it('returns the current value of the store, even outside an effect', () => {
		const { store } = tracked('first');
		const value = createStoreValue(store);
		expect(value.current).toBe('first');

		store.set('second');

		expect(value.current).toBe('second');
	});

	it('re-runs effects that read it when the store changes', () => {
		const { store } = tracked('first');
		const value = createStoreValue(store);
		const { seen, destroy } = observe(() => value.current);

		store.set('second');
		flushSync();
		destroy();

		expect(seen).toEqual(['first', 'second']);
	});

	it('unsubscribes once the effects reading it are destroyed', async () => {
		const { store, active } = tracked('first');
		const value = createStoreValue(store);
		const { destroy } = observe(() => value.current);
		expect(active()).toBe(1);

		destroy();
		await settle();

		expect(active()).toBe(0);
	});
});
