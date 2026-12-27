import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRouter } from 'vue-router';
import type { Router, RouterHistory } from 'vue-router';
import { createBrowserNavigator } from '../src/router/index.js';
import type { BrowserNavigator } from '../src/router/index.js';
import { createNavigatorHistory } from '../src/vue-router/index.js';
import { currentUrl, nextPopState, resetUrl, settle } from './support/browser.js';

const Page = { render: () => null };

let navigator: BrowserNavigator;
let history: RouterHistory;
let router: Router;

const nextNavigation = () =>
	new Promise<void>((resolve) => {
		const remove = router.afterEach(() => {
			remove();
			resolve();
		});
	});

const during = async (action: () => unknown) => {
	const navigated = nextNavigation();
	action();
	await navigated;
};

const start = async () => {
	history = createNavigatorHistory(navigator.scope('/orders'));
	router = createRouter({
		history,
		routes: [
			{ path: '/', component: Page },
			{ path: '/:id', component: Page },
		],
	});
	await router.push(history.location);
	await router.isReady();
};

beforeEach(async () => {
	resetUrl('/orders');
	navigator = createBrowserNavigator();
	await start();
});

afterEach(() => {
	history.destroy();
	navigator.destroy();
});

describe('createNavigatorHistory', () => {
	it('has an empty base, the scoped location, an object state and full hrefs', () => {
		expect(history.base).toBe('');
		expect(history.location).toBe('/');
		expect(history.state).toBeTypeOf('object');
		expect(history.state).not.toBeNull();
		expect(new URL(history.createHref('/2'), location.href).pathname).toBe('/orders/2');
		expect(new URL(router.resolve('/2').href, location.href).pathname).toBe('/orders/2');
	});

	it('starts on a deep link', async () => {
		history.destroy();
		navigator.replace('/orders/2?tab=historique');

		await start();

		expect(router.currentRoute.value.fullPath).toBe('/2?tab=historique');
	});

	it('writes an internal push to the URL with a single navigation', async () => {
		const navigations = vi.fn();
		router.afterEach(navigations);

		await router.push('/2');
		await settle();

		expect(currentUrl()).toBe('/orders/2');
		expect(history.location).toBe('/2');
		expect(navigations).toHaveBeenCalledTimes(1);
	});

	it('does not add an entry on router.replace', async () => {
		const length = window.history.length;

		await router.replace('/3');

		expect(window.history.length).toBe(length);
		expect(currentUrl()).toBe('/orders/3');
	});

	it('follows an external push', async () => {
		await during(() => navigator.push('/orders/3'));

		expect(router.currentRoute.value.path).toBe('/3');
		expect(currentUrl()).toBe('/orders/3');
	});

	it('follows browser back and forward', async () => {
		await router.push('/1');
		await router.push('/2');

		await during(() => window.history.back());
		expect(router.currentRoute.value.path).toBe('/1');
		await during(() => window.history.forward());

		expect(router.currentRoute.value.path).toBe('/2');
	});

	it('goes back through router.back', async () => {
		await router.push('/1');

		await during(() => router.back());

		expect(router.currentRoute.value.path).toBe('/');
		expect(currentUrl()).toBe('/orders');
	});

	it('ignores navigations outside its base', async () => {
		await router.push('/2');

		navigator.push('/stock/1');
		await settle();

		expect(router.currentRoute.value.path).toBe('/2');
		expect(currentUrl()).toBe('/stock/1');
	});

	it('restores the URL when a guard cancels a back navigation', async () => {
		await router.push('/1');
		await router.push('/2');
		const guard = vi.fn(() => false);
		router.beforeEach(guard);
		const back = nextPopState();

		window.history.back();
		await back;
		const restored = nextPopState();
		await restored;
		await settle();

		expect(currentUrl()).toBe('/orders/2');
		expect(router.currentRoute.value.path).toBe('/2');
		expect(guard).toHaveBeenCalledTimes(1);
	});

	it('gives listeners a pop with delta and direction for external updates only', async () => {
		const listener = vi.fn();
		history.listen(listener);
		history.push('/1');
		history.replace('/2');
		expect(listener).not.toHaveBeenCalled();

		navigator.push('/orders/3');
		expect(listener).toHaveBeenLastCalledWith('/3', '/2', expect.objectContaining({ type: 'pop' }));
		const popped = nextPopState();
		window.history.back();
		await popped;

		expect(listener).toHaveBeenLastCalledWith('/2', '/3', { type: 'pop', delta: -1, direction: 'back' });
	});

	it('stays silent on go with triggerListeners false', async () => {
		history.push('/1');
		const listener = vi.fn();
		history.listen(listener);
		const popped = nextPopState();

		history.go(-1, false);
		await popped;

		expect(listener).not.toHaveBeenCalled();
		expect(history.location).toBe('/');
	});

	it('calls no listener after destroy', () => {
		const listener = vi.fn();
		history.listen(listener);

		history.destroy();
		navigator.push('/orders/3');

		expect(listener).not.toHaveBeenCalled();
	});
});
