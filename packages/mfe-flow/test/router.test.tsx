import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBrowserNavigator, createExternalNavigator, interceptLinks } from '../src/router/index.js';
import type { BrowserNavigator, NavigationUpdate } from '../src/router/index.js';
import { currentUrl, nextPopState, resetUrl } from './support/browser.js';

let navigator: BrowserNavigator;
const created: BrowserNavigator[] = [];

const createNavigator = () => {
	const next = createBrowserNavigator();
	created.push(next);
	return next;
};

const travel = async (delta: number) => {
	const popped = nextPopState();
	navigator.go(delta);
	await popped;
};

const recorded = (target: { subscribe(listener: (update: NavigationUpdate) => void): () => void }) => {
	const updates: NavigationUpdate[] = [];
	target.subscribe((update) => updates.push(update));
	return updates;
};

beforeEach(() => {
	resetUrl();
	navigator = createNavigator();
});

afterEach(() => {
	for (const instance of created.splice(0)) {
		instance.destroy();
	}
	document.body.replaceChildren();
});

describe('createBrowserNavigator', () => {
	it('exposes pathname, search and hash as path', () => {
		resetUrl('/a/b?x=1#c');

		expect(createNavigator().path).toBe('/a/b?x=1#c');
	});

	it('replaces a missing history state with index 0 and keeps the URL', () => {
		resetUrl('/a?x=1#c');

		createNavigator();

		expect(history.state.index).toBe(0);
		expect(currentUrl()).toBe('/a?x=1#c');
	});

	it('replaces a foreign history state with index 0 and keeps the URL', () => {
		history.replaceState({ somebody: 'else' }, '', '/a');

		createNavigator();

		expect(history.state.index).toBe(0);
		expect(currentUrl()).toBe('/a');
	});

	it('keeps the entry it wrote before, as after a reload', () => {
		navigator.push('/a', { id: 1 });

		const reloaded = createNavigator();

		expect(history.state.index).toBe(1);
		expect(reloaded.state).toEqual({ id: 1 });
	});

	it('writes { index, state } on push and increments the index', () => {
		navigator.push('/a', 'first');
		navigator.push('/b?q=2#h', 'second');

		expect(history.state).toEqual({ index: 2, state: 'second' });
		expect(currentUrl()).toBe('/b?q=2#h');
		expect(navigator.path).toBe('/b?q=2#h');
		expect(navigator.state).toBe('second');
	});

	it('keeps the index and history length on replace', () => {
		navigator.push('/a');
		const length = history.length;

		navigator.replace('/b', 'replaced');

		expect(history.length).toBe(length);
		expect(history.state).toEqual({ index: 1, state: 'replaced' });
		expect(navigator.path).toBe('/b');
	});

	it('notifies listeners synchronously on push and replace', () => {
		const updates = recorded(navigator);

		navigator.push('/a', 1);
		expect(updates).toHaveLength(1);
		navigator.replace('/b', 2);

		expect(updates).toEqual([
			expect.objectContaining({ path: '/a', state: 1, action: 'push' }),
			expect.objectContaining({ path: '/b', state: 2, action: 'replace' }),
		]);
	});

	it('notifies back and forward as pop with the index difference', async () => {
		navigator.push('/a', 'a');
		navigator.push('/b');
		navigator.push('/c');
		const updates = recorded(navigator);

		await travel(-2);
		await travel(1);

		expect(updates).toEqual([
			{ path: '/a', state: 'a', action: 'pop', delta: -2 },
			expect.objectContaining({ path: '/b', action: 'pop', delta: 1 }),
		]);
	});

	it('continues the index from the current entry when pushing after back', async () => {
		navigator.push('/a');
		navigator.push('/b');
		await travel(-1);

		navigator.push('/c');

		expect(history.state.index).toBe(2);
	});

	it('reports delta 0 for an entry it did not write', () => {
		navigator.push('/a');
		const updates = recorded(navigator);

		history.pushState(null, '', '/a#section');
		window.dispatchEvent(new PopStateEvent('popstate', { state: null }));

		expect(updates).toEqual([expect.objectContaining({ path: '/a#section', action: 'pop', delta: 0 })]);
	});

	it('stops calling a listener that unsubscribed', () => {
		const listener = vi.fn();
		const unsubscribe = navigator.subscribe(listener);

		unsubscribe();
		navigator.push('/a');

		expect(listener).not.toHaveBeenCalled();
	});

	it('does not call a listener removed during the notification and still calls the others', () => {
		const removed = vi.fn();
		const last = vi.fn();
		let unsubscribeRemoved: () => void = () => undefined;
		navigator.subscribe(() => unsubscribeRemoved());
		unsubscribeRemoved = navigator.subscribe(removed);
		navigator.subscribe(last);

		navigator.push('/a');

		expect(removed).not.toHaveBeenCalled();
		expect(last).toHaveBeenCalledTimes(1);
	});

	it('survives a listener added during the notification', () => {
		const added = vi.fn();
		const last = vi.fn();
		const unsubscribe = navigator.subscribe(() => {
			unsubscribe();
			navigator.subscribe(added);
		});
		navigator.subscribe(last);

		navigator.push('/a');
		added.mockClear();
		navigator.push('/b');

		expect(last).toHaveBeenCalledTimes(2);
		expect(added).toHaveBeenCalledTimes(1);
	});

	it('stops listening to popstate after destroy', async () => {
		navigator.push('/a');
		const listener = vi.fn();
		navigator.subscribe(listener);

		navigator.destroy();
		const popped = nextPopState();
		history.back();
		await popped;

		expect(listener).not.toHaveBeenCalled();
	});
});

describe('navigator.scope', () => {
	it.each([
		['/orders', '/'],
		['/orders/', '/'],
		['/orders/2?x=1#a', '/2?x=1#a'],
		['/orders?x=1', '/?x=1'],
	])('maps the URL %s to the scoped path %s', (url, path) => {
		resetUrl(url);

		expect(createNavigator().scope('/orders').path).toBe(path);
	});

	it.each(['orders', '/orders/', 'orders/'])('normalizes the base %s', (base) => {
		resetUrl('/orders/2');

		expect(createNavigator().scope(base).path).toBe('/2');
	});

	it('treats a path sharing only a prefix as outside', () => {
		resetUrl('/orders-archive/2');

		const scoped = createNavigator().scope('/orders');

		expect(scoped.path).toBe('/');
		expect(scoped.state).toBeUndefined();
	});

	it.each([
		['/', '/orders'],
		['/?x=1', '/orders?x=1'],
		['/2?tab=a#b', '/orders/2?tab=a#b'],
	])('pushes %s to the URL %s', (path, url) => {
		navigator.scope('/orders').push(path);

		expect(currentUrl()).toBe(url);
	});

	it('replaces inside the base without adding an entry', () => {
		navigator.push('/orders/1');
		const length = history.length;
		const scoped = navigator.scope('/orders');

		scoped.replace('/2', 'kept');

		expect(history.length).toBe(length);
		expect(currentUrl()).toBe('/orders/2');
		expect(scoped.state).toBe('kept');
	});

	it('creates the href including the base', () => {
		const href = navigator.scope('/orders').createHref('/2?tab=a');
		const url = new URL(href, location.href);

		expect(`${url.pathname}${url.search}`).toBe('/orders/2?tab=a');
	});

	it('notifies with the scoped path', () => {
		const updates = recorded(navigator.scope('/orders'));

		navigator.push('/orders/2', 'two');

		expect(updates).toEqual([expect.objectContaining({ path: '/2', state: 'two', action: 'push' })]);
	});

	it('stays silent and keeps the last inside values while the URL is outside the base', () => {
		const scoped = navigator.scope('/orders');
		scoped.push('/2', 'two');
		const updates = recorded(scoped);

		navigator.push('/stock/1', 'other');
		navigator.replace('/orders-archive');

		expect(updates).toEqual([]);
		expect(scoped.path).toBe('/2');
		expect(scoped.state).toBe('two');
	});

	it('notifies again with the pop delta when the URL comes back inside', async () => {
		const scoped = navigator.scope('/orders');
		scoped.push('/2');
		navigator.push('/stock');
		const updates = recorded(scoped);

		await travel(-1);

		expect(updates).toEqual([expect.objectContaining({ path: '/2', action: 'pop', delta: -1 })]);
	});

	it('nests scopes', () => {
		const nested = navigator.scope('/shop').scope('/orders');

		nested.push('/2');

		expect(currentUrl()).toBe('/shop/orders/2');
		expect(nested.path).toBe('/2');
	});
});

describe('interceptLinks', () => {
	let prevented: boolean;
	let cleanup: () => void;

	const observeDefault = (event: Event) => {
		prevented = event.defaultPrevented;
		event.preventDefault();
	};

	const link = (href: string, attributes: Record<string, string> = {}, parent: Node = document.body) => {
		const anchor = document.createElement('a');
		anchor.setAttribute('href', href);
		for (const [name, value] of Object.entries(attributes)) {
			anchor.setAttribute(name, value);
		}
		anchor.textContent = 'link';
		parent.appendChild(anchor);
		return anchor;
	};

	const click = (target: Element, init: MouseEventInit = {}) => {
		target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, button: 0, ...init }));
	};

	beforeEach(() => {
		prevented = false;
		resetUrl('/current?q=1');
		window.addEventListener('click', observeDefault);
		cleanup = interceptLinks(navigator, document);
	});

	afterEach(() => {
		cleanup();
		window.removeEventListener('click', observeDefault);
	});

	it('pushes the link target and prevents the page load', () => {
		click(link('/stock/2?tab=a#b'));

		expect(prevented).toBe(true);
		expect(navigator.path).toBe('/stock/2?tab=a#b');
	});

	it('finds the closest link from a child of it', () => {
		const anchor = link('/stock');
		const child = anchor.appendChild(document.createElement('span'));

		click(child);

		expect(navigator.path).toBe('/stock');
	});

	it('finds a link inside a shadow root', () => {
		const host = document.body.appendChild(document.createElement('div'));
		const anchor = link('/shadow', {}, host.attachShadow({ mode: 'open' }));

		click(anchor);

		expect(navigator.path).toBe('/shadow');
	});

	it('handles a link with target _self', () => {
		click(link('/stock', { target: '_self' }));

		expect(navigator.path).toBe('/stock');
	});

	it.each<[string, string, Record<string, string>]>([
		['another target', '/stock', { target: '_blank' }],
		['the download attribute', '/file', { download: '' }],
		['another origin', 'http://other.test/stock', {}],
		['only a hash difference', '#section', {}],
		['only a hash difference written in full', '/current?q=1#section', {}],
	])('ignores a link with %s', (_, href, attributes) => {
		click(link(href, attributes));

		expect(prevented).toBe(false);
		expect(navigator.path).toBe('/current?q=1');
	});

	it.each<[string, MouseEventInit]>([
		['the meta key', { metaKey: true }],
		['the control key', { ctrlKey: true }],
		['the shift key', { shiftKey: true }],
		['the alt key', { altKey: true }],
		['the middle button', { button: 1 }],
		['the secondary button', { button: 2 }],
	])('ignores a click with %s', (_, init) => {
		click(link('/stock'), init);

		expect(prevented).toBe(false);
		expect(navigator.path).toBe('/current?q=1');
	});

	it('ignores a click that is already default prevented', () => {
		const anchor = link('/stock');
		anchor.addEventListener('click', (event) => event.preventDefault());

		click(anchor);

		expect(navigator.path).toBe('/current?q=1');
	});

	it('stops intercepting after cleanup', () => {
		cleanup();

		click(link('/stock'));

		expect(prevented).toBe(false);
		expect(navigator.path).toBe('/current?q=1');
	});

	it('only intercepts inside an element target', () => {
		cleanup();
		const root = document.body.appendChild(document.createElement('div'));
		cleanup = interceptLinks(navigator, root);

		click(link('/outside'));
		expect(navigator.path).toBe('/current?q=1');
		click(link('/inside', {}, root));

		expect(navigator.path).toBe('/inside');
	});
});

describe('createExternalNavigator', () => {
	it('exposes the path, state and href of the wrapped navigator', () => {
		const scoped = navigator.scope('/orders');
		const external = createExternalNavigator(scoped);

		external.push('/2', 'two');

		expect(external.path).toBe('/2');
		expect(external.state).toBe('two');
		expect(external.createHref('/3')).toBe(scoped.createHref('/3'));
	});

	it('skips updates caused by its own push and replace', () => {
		const external = createExternalNavigator(navigator);
		const updates = recorded(external);

		external.push('/a');
		external.replace('/b');

		expect(updates).toEqual([]);
		expect(currentUrl()).toBe('/b');
	});

	it('reports updates made by others, including another wrapper', () => {
		const external = createExternalNavigator(navigator);
		const updates = recorded(external);

		navigator.push('/a');
		createExternalNavigator(navigator).replace('/b');

		expect(updates.map(({ path, action }) => [path, action])).toEqual([
			['/a', 'push'],
			['/b', 'replace'],
		]);
	});

	it('reports a pop it did not silence', async () => {
		navigator.push('/a');
		navigator.push('/b');
		const external = createExternalNavigator(navigator);
		const updates = recorded(external);
		const popped = nextPopState();

		external.go(-1);
		await popped;

		expect(updates).toEqual([expect.objectContaining({ path: '/a', action: 'pop', delta: -1 })]);
	});

	it('skips only the next pop after a silent go', async () => {
		navigator.push('/a');
		navigator.push('/b');
		const external = createExternalNavigator(navigator);
		const updates = recorded(external);
		const silenced = nextPopState();
		external.go(-1, { silent: true });
		await silenced;
		expect(updates).toEqual([]);

		await travel(-1);

		expect(updates).toEqual([expect.objectContaining({ path: '/', action: 'pop', delta: -1 })]);
	});
});
