import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createBrowserNavigator, createMemoryNavigator, interceptWidgetLinks } from '../src/router/index.js';
import type { BrowserNavigator, Navigator } from '../src/router/index.js';
import { recorded, trackedBlocker, unloadPrevented } from './support/blockers.js';
import { currentUrl, resetUrl } from './support/browser.js';

let page: BrowserNavigator;
let memory: Navigator;

beforeEach(() => {
	resetUrl('/home');
	page = createBrowserNavigator();
	memory = createMemoryNavigator({ root: page });
});

afterEach(() => {
	page.destroy();
	document.body.replaceChildren();
});

describe('createMemoryNavigator', () => {
	it.each([
		[undefined, '/'],
		['/3?tab=a', '/3?tab=a'],
	])('starts at the initial path %s', (initialPath, path) => {
		expect(createMemoryNavigator({ root: page, initialPath }).path).toBe(path);
	});

	it('never reads or writes the page URL and history', () => {
		const length = history.length;

		memory.push('/1');
		memory.replace('/2');
		memory.go(-1);

		expect(currentUrl()).toBe('/home');
		expect(history.length).toBe(length);
		page.push('/elsewhere');
		expect(memory.path).toBe('/');
	});

	it('notifies push, replace and go synchronously with the browser update shape', () => {
		const updates = recorded(memory);

		memory.push('/1', 'one');
		memory.replace('/2', 'two');
		memory.go(-1);

		expect(updates).toEqual([
			expect.objectContaining({ path: '/1', state: 'one', action: 'push' }),
			expect.objectContaining({ path: '/2', state: 'two', action: 'replace' }),
			expect.objectContaining({ path: '/', action: 'pop', delta: -1 }),
		]);
		expect(memory.path).toBe('/');
	});

	it('drops the forward entries on push', () => {
		memory.push('/1');
		memory.push('/2');
		memory.go(-2);

		memory.push('/3');
		memory.go(1);
		expect(memory.path).toBe('/3');
		memory.go(-1);

		expect(memory.path).toBe('/');
	});

	it.each([-1, 1, 5])('does nothing on go(%i) outside its entries', (delta) => {
		const updates = recorded(memory);

		memory.go(delta);

		expect(memory.path).toBe('/');
		expect(updates).toEqual([]);
	});

	it('creates hash hrefs', () => {
		expect(memory.createHref('/3')).toBe('#/3');
	});

	it('has the page navigator as root, even from a scoped or memory root', () => {
		expect(memory.root).toBe(page);
		expect(createMemoryNavigator({ root: page.scope('/a') }).root).toBe(page);
		expect(createMemoryNavigator({ root: memory }).root).toBe(page);
		expect(memory.scope('/a').root).toBe(page);
	});

	it('scopes its own entries', () => {
		const scoped = memory.scope('/shop');

		scoped.push('/2');

		expect(scoped.path).toBe('/2');
		expect(memory.path).toBe('/shop/2');
		expect(currentUrl()).toBe('/home');
	});
});

describe('memory navigator blocking', () => {
	it.each<[string, (target: Navigator) => void]>([
		['push', (target) => target.push('/b', 'next')],
		['replace', (target) => target.replace('/b', 'next')],
		['go', (target) => target.go(-1)],
	])('blocks a dirty %s and performs it on proceed', (kind, attempt) => {
		memory.push('/a');
		const tracked = trackedBlocker();
		memory.block(tracked.blocker);
		const updates = recorded(memory);

		attempt(memory);
		expect(memory.path).toBe('/a');
		expect(updates).toEqual([]);
		tracked.asked[0]?.proceed();

		expect(memory.path).toBe(kind === 'go' ? '/' : '/b');
		expect(updates).toHaveLength(1);
	});

	it('lets query, hash and forced navigations pass', () => {
		memory.push('/a');
		const tracked = trackedBlocker();
		memory.block(tracked.blocker);

		memory.push('/a?page=2');
		memory.replace('/a#section');
		memory.push('/b', undefined, { force: true });
		memory.go(-1, { force: true });

		expect(tracked.asked).toEqual([]);
	});

	it('asks two dirty blockers in turn and stops on cancel', () => {
		const first = trackedBlocker();
		const second = trackedBlocker();
		memory.block(first.blocker);
		memory.block(second.blocker);

		memory.push('/a');
		first.asked[0]?.proceed();
		second.asked[0]?.cancel();
		expect(memory.path).toBe('/');
		memory.push('/a');
		first.asked[1]?.proceed();
		second.asked[1]?.proceed();

		expect(memory.path).toBe('/a');
	});

	it('also asks when the page is left', () => {
		const tracked = trackedBlocker();
		memory.block(tracked.blocker);

		expect(unloadPrevented()).toBe(true);
		page.push('/elsewhere');
		expect(currentUrl()).toBe('/home');
		tracked.asked[0]?.proceed();

		expect(currentUrl()).toBe('/elsewhere');
	});

	it('removes both registrations with the returned function', () => {
		const tracked = trackedBlocker();
		const remove = memory.block(tracked.blocker);

		remove();
		remove();
		memory.push('/a');
		page.push('/elsewhere');

		expect(tracked.asked).toEqual([]);
		expect(memory.path).toBe('/a');
		expect(currentUrl()).toBe('/elsewhere');
	});
});

describe('interceptWidgetLinks', () => {
	let target: HTMLElement;
	let prevented: boolean;
	let cleanup: () => void;

	const observeDefault = (event: Event) => {
		prevented = event.defaultPrevented;
		event.preventDefault();
	};

	const link = (href: string, attributes: Record<string, string> = {}, parent: Node = target) => {
		const anchor = document.createElement('a');
		anchor.setAttribute('href', href);
		for (const [name, value] of Object.entries(attributes)) {
			anchor.setAttribute(name, value);
		}
		anchor.textContent = 'link';
		parent.appendChild(anchor);
		return anchor;
	};

	const click = (element: Element, init: MouseEventInit = {}) => {
		element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, button: 0, ...init }));
	};

	beforeEach(() => {
		prevented = false;
		target = document.body.appendChild(document.createElement('div'));
		window.addEventListener('click', observeDefault);
		cleanup = interceptWidgetLinks(memory, target);
	});

	afterEach(() => {
		cleanup();
		window.removeEventListener('click', observeDefault);
	});

	it.each<[string, Record<string, string>]>([
		['no target', {}],
		['target _self', { target: '_self' }],
	])('pushes a hash link with %s', (_, attributes) => {
		click(link('#/3', attributes));

		expect(prevented).toBe(true);
		expect(memory.path).toBe('/3');
		expect(currentUrl()).toBe('/home');
	});

	it('finds the link from a child and inside a shadow root', () => {
		click(link('#/3').appendChild(document.createElement('span')));
		expect(memory.path).toBe('/3');
		const host = target.appendChild(document.createElement('div'));

		click(link('#/4', {}, host.attachShadow({ mode: 'open' })));

		expect(memory.path).toBe('/4');
	});

	it.each<[string, string, Record<string, string>]>([
		['a page path', '/billing/2', {}],
		['a plain anchor', '#section', {}],
		['a full URL with a hash path', 'http://localhost:3000/home#/3', {}],
		['another target', '#/3', { target: '_blank' }],
		['the download attribute', '#/3', { download: '' }],
	])('leaves %s untouched', (_, href, attributes) => {
		click(link(href, attributes));

		expect(prevented).toBe(false);
		expect(memory.path).toBe('/');
	});

	it.each<[string, MouseEventInit]>([
		['the meta key', { metaKey: true }],
		['the control key', { ctrlKey: true }],
		['the shift key', { shiftKey: true }],
		['the alt key', { altKey: true }],
		['the middle button', { button: 1 }],
	])('leaves a click with %s untouched', (_, init) => {
		click(link('#/3'), init);

		expect(prevented).toBe(false);
		expect(memory.path).toBe('/');
	});

	it('leaves an already prevented click alone', () => {
		const anchor = link('#/3');
		anchor.addEventListener('click', (event) => event.preventDefault());

		click(anchor);

		expect(memory.path).toBe('/');
	});

	it('stops after cleanup', () => {
		cleanup();

		click(link('#/3'));

		expect(memory.path).toBe('/');
	});
});
