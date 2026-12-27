import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { createRouter, RouterView } from 'vue-router';
import { createBrowserNavigator } from '../src/router/index.js';
import type { BrowserNavigator, Navigator } from '../src/router/index.js';
import { defineVueApp } from '../src/vue/index.js';
import { createNavigatorHistory } from '../src/vue-router/index.js';
import { currentUrl, deferred, resetUrl, settle } from './support/browser.js';

type Props = { name: string };

let navigator: BrowserNavigator;
let element: HTMLDivElement;

beforeEach(() => {
	resetUrl();
	navigator = createBrowserNavigator();
	element = document.body.appendChild(document.createElement('div'));
});

afterEach(() => {
	navigator.destroy();
	document.body.replaceChildren();
});

const counting = () => {
	const setups = vi.fn();
	const component = defineComponent({
		props: { name: { type: String, required: true } },
		setup(props) {
			setups();
			const count = ref(0);
			return () => [h('p', `Hello ${props.name}`), h('button', { onClick: () => count.value++ }, `Count ${count.value}`)];
		},
	});
	return { component, setups };
};

const context = () => ({ element, navigator, props: { name: 'Antsa' }, onError: vi.fn() });

describe('defineVueApp', () => {
	it('renders the component with its props', async () => {
		await defineVueApp<Props>(counting().component).mount(context());

		expect(element.querySelector('p')?.textContent).toBe('Hello Antsa');
	});

	it('applies new props reactively without recreating the component', async () => {
		const { component, setups } = counting();
		const mounted = await defineVueApp<Props>(component).mount(context());
		element.querySelector('button')?.click();
		await nextTick();

		mounted.update({ name: 'Noor' });
		await nextTick();

		expect(element.querySelector('p')?.textContent).toBe('Hello Noor');
		expect(element.querySelector('button')?.textContent).toBe('Count 1');
		expect(setups).toHaveBeenCalledTimes(1);
	});

	it('awaits setup, given the navigator, before mounting', async () => {
		const ready = deferred();
		const setup = vi.fn((_app: unknown, _context: { navigator: Navigator }) => ready.promise);
		const request = context();

		const mounting = defineVueApp<Props>(counting().component, { setup }).mount(request);
		await settle();
		expect(element.textContent).toBe('');
		ready.resolve();
		await mounting;

		expect(setup.mock.calls[0]?.[1].navigator).toBe(request.navigator);
		expect(element.textContent).toContain('Hello Antsa');
	});

	it('rejects the mount when setup fails', async () => {
		const app = defineVueApp<Props>(counting().component, { setup: () => Promise.reject(new Error('setup failed')) });

		await expect(async () => app.mount(context())).rejects.toThrow('setup failed');
	});

	it('removes its content on unmount', async () => {
		const mounted = await defineVueApp<Props>(counting().component).mount(context());

		await mounted.unmount();

		expect(element.textContent).toBe('');
	});

	it('runs a router installed by setup on the navigator history', async () => {
		navigator.replace('/orders/2');
		const Root = defineComponent({ inheritAttrs: false, setup: () => () => h(RouterView) });
		const app = defineVueApp<Props>(Root, {
			setup: (vueApp, { navigator: target }) => {
				const routes = [{ path: '/:id', component: { render: () => h('h2', 'Detail') } }, { path: '/', component: { render: () => h('h2', 'List') } }];
				vueApp.use(createRouter({ history: createNavigatorHistory(target), routes }));
			},
		});

		await app.mount({ ...context(), navigator: navigator.scope('/orders') });

		await vi.waitFor(() => expect(element.textContent).toBe('Detail'));
		navigator.push('/orders');
		await vi.waitFor(() => expect(element.textContent).toBe('List'));
		expect(currentUrl()).toBe('/orders');
	});
});
