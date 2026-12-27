import { flushSync, mount, unmount } from 'svelte';
import * as internal from 'svelte/internal/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MountedApp } from '../src/app/index.js';
import { createBrowserNavigator } from '../src/router/index.js';
import type { BrowserNavigator, Navigator } from '../src/router/index.js';
import { createStore } from '../src/store/index.js';
import { defineSvelteApp, useNavigator, usePlatform } from '../src/svelte/index.js';
import { resetUrl } from './support/browser.js';

const { push, pop, render_effect: renderEffect } = internal as unknown as {
	push(props: object, runes: boolean): void;
	pop(): void;
	render_effect(effect: () => void | (() => void)): void;
};

type FakePlatform = { name: string; theme: ReturnType<typeof createStore<string>> };

const fakePlatform = (name: string): FakePlatform => ({ name, theme: createStore('light') });

let navigator: BrowserNavigator;
const mounted: MountedApp<object>[] = [];

beforeEach(() => {
	resetUrl();
	navigator = createBrowserNavigator();
});

afterEach(async () => {
	for (const handle of mounted.splice(0)) {
		await handle.unmount();
	}
	navigator.destroy();
	document.body.replaceChildren();
});

const component = (body: (anchor: ChildNode) => void) => (anchor: ChildNode, props: object) => {
	push(props, true);
	body(anchor);
	pop();
};

const probe = () => {
	const platforms: unknown[] = [];
	const navigators: Navigator[] = [];
	const renders = vi.fn();
	const Leaf = component((anchor) => {
		const platform = usePlatform() as FakePlatform;
		platforms.push(platform);
		navigators.push(useNavigator());
		const paragraph = document.createElement('p');
		anchor.before(paragraph);
		renderEffect(() => {
			renders();
			paragraph.textContent = platform.name;
		});
		renderEffect(() => () => paragraph.remove());
	});
	const Middle = component((anchor) => Leaf(anchor, {}));
	const Root = component((anchor) => Middle(anchor, {}));
	const app = defineSvelteApp<object>(Root as unknown as Parameters<typeof defineSvelteApp<object>>[0]);
	return { app, platforms, navigators, renders };
};

const mountApp = async (app: ReturnType<typeof probe>['app'], platform: unknown) => {
	const element = document.body.appendChild(document.createElement('div'));
	mounted.push(await app.mount({ element, navigator, platform, props: {}, onError: vi.fn() }));
	flushSync();
	return element;
};

describe('Svelte hooks', () => {
	it('returns the platform and navigator given at mount by identity, deep in the tree', async () => {
		const { app, platforms, navigators } = probe();
		const platform = fakePlatform('first');

		const element = await mountApp(app, platform);

		expect(element.textContent).toBe('first');
		expect(platforms[0]).toBe(platform);
		expect(navigators[0]).toBe(navigator);
	});

	it('keeps two simultaneous mounts with different platforms separate', async () => {
		const { app, platforms } = probe();
		const firstPlatform = fakePlatform('first');
		const secondPlatform = fakePlatform('second');

		const first = await mountApp(app, firstPlatform);
		const second = await mountApp(app, secondPlatform);

		expect(first.textContent).toBe('first');
		expect(second.textContent).toBe('second');
		expect(platforms[0]).toBe(firstPlatform);
		expect(platforms[1]).toBe(secondPlatform);
	});

	it.each<[string, () => unknown]>([
		['usePlatform', () => usePlatform()],
		['useNavigator', () => useNavigator()],
	])('%s throws outside an app mounted by frontweave', async (hookName, hook) => {
		let failure: unknown;
		const Outside = component(() => {
			try {
				hook();
			} catch (error) {
				failure = error;
			}
		});
		const instance = mount(Outside as unknown as Parameters<typeof mount>[0], { target: document.body });
		flushSync();
		await unmount(instance);

		expect(failure).toBeInstanceOf(Error);
		const message = failure instanceof Error ? failure.message : '';
		expect(message).toContain(hookName);
		expect(message).toContain('frontweave');
	});

	it('does not re-run effects when a store inside the platform changes without createStoreValue', async () => {
		const { app, renders } = probe();
		const platform = fakePlatform('first');
		await mountApp(app, platform);
		renders.mockClear();

		platform.theme.set('dark');
		flushSync();

		expect(renders).not.toHaveBeenCalled();
	});
});
