import { flushSync } from 'svelte';
import * as internal from 'svelte/internal/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MountedApp } from '../src/app/index.js';
import { createBrowserNavigator } from '../src/router/index.js';
import type { BrowserNavigator } from '../src/router/index.js';
import { defineSvelteApp, useLeaveGuard, useNavigator } from '../src/svelte/index.js';
import { unloadPrevented } from './support/blockers.js';
import { currentUrl, resetUrl, settle } from './support/browser.js';

const { push, pop, render_effect: renderEffect } = internal as unknown as {
	push(props: object, runes: boolean): void;
	pop(): void;
	render_effect(effect: () => void | (() => void)): void;
};

let navigator: BrowserNavigator;
const mounted: MountedApp<object>[] = [];

const idle = async () => {
	for (let turn = 0; turn < 10; turn += 1) {
		await settle();
	}
	flushSync();
};

beforeEach(() => {
	resetUrl('/x');
	navigator = createBrowserNavigator();
});

afterEach(async () => {
	for (const handle of mounted.splice(0)) {
		await handle.unmount();
	}
	navigator.destroy();
	await idle();
	document.body.replaceChildren();
});

const mountGuarded = async () => {
	const note = { text: '' };
	const seen: boolean[] = [];
	let guard: ReturnType<typeof useLeaveGuard> | undefined;
	let inner: ReturnType<typeof useNavigator> | undefined;
	const Root = (_anchor: ChildNode, props: object) => {
		push(props, true);
		const current = useLeaveGuard(() => note.text !== '');
		guard = current;
		inner = useNavigator();
		renderEffect(() => {
			seen.push(current.isBlocked);
		});
		pop();
	};
	const app = defineSvelteApp<object>(Root as unknown as Parameters<typeof defineSvelteApp<object>>[0]);
	const element = document.body.appendChild(document.createElement('div'));
	const handle = await app.mount({ element, navigator: navigator.scope('/x'), platform: {}, props: {}, onError: vi.fn() });
	mounted.push(handle);
	flushSync();
	if (guard === undefined || inner === undefined) {
		throw new Error('component not mounted');
	}
	const unmount = async () => {
		mounted.splice(mounted.indexOf(handle), 1);
		await handle.unmount();
	};
	return { note, seen, guard, inner, unmount };
};

describe('Svelte useLeaveGuard', () => {
	it.each<[string, (target: BrowserNavigator, inner: ReturnType<typeof useNavigator>) => void]>([
		['a navigation of the remote', (_, inner) => inner.push('/other')],
		['a push from the shell', (target) => target.push('/x/other')],
	])('blocks %s with a reactive isBlocked', async (_, attempt) => {
		const { note, seen, guard, inner } = await mountGuarded();
		note.text = 'draft';

		attempt(navigator, inner);
		flushSync();
		expect(seen.at(-1)).toBe(true);
		expect(currentUrl()).toBe('/x');
		guard.cancel();
		flushSync();
		expect(seen.at(-1)).toBe(false);
		expect(currentUrl()).toBe('/x');

		attempt(navigator, inner);
		guard.proceed();
		flushSync();

		expect(seen.at(-1)).toBe(false);
		expect(currentUrl()).toBe('/x/other');
	});

	it('blocks the browser Back button and goes back on proceed', async () => {
		const { note, guard, inner } = await mountGuarded();
		inner.push('/other');
		note.text = 'draft';

		history.back();
		await vi.waitFor(() => expect(guard.isBlocked).toBe(true));
		expect(currentUrl()).toBe('/x/other');
		guard.proceed();

		await vi.waitFor(() => expect(currentUrl()).toBe('/x'));
	});

	it('never asks while not dirty', async () => {
		const { guard, inner } = await mountGuarded();

		inner.push('/other');

		expect(guard.isBlocked).toBe(false);
		expect(currentUrl()).toBe('/x/other');
	});

	it('replaces the waiting navigation with a new attempt', async () => {
		const { note, guard } = await mountGuarded();
		note.text = 'draft';
		navigator.push('/first');

		navigator.push('/second');
		guard.proceed();
		await idle();

		expect(currentUrl()).toBe('/second');
		expect(guard.isBlocked).toBe(false);
	});

	it('cancels the waiting navigation and stops blocking when unmounted', async () => {
		const { note, unmount } = await mountGuarded();
		note.text = 'draft';
		navigator.push('/elsewhere');

		await unmount();
		await idle();
		expect(unloadPrevented()).toBe(false);
		expect(currentUrl()).toBe('/x');
		navigator.push('/after');

		expect(currentUrl()).toBe('/after');
	});
});
