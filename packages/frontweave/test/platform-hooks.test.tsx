import '@angular/compiler';
import { Component, inject, Injector, runInInjectionContext } from '@angular/core';
import { provideRouter, RouterOutlet } from '@angular/router';
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, defineComponent, h } from 'vue';
import { createRouter, RouterView } from 'vue-router';
import { defineAngularApp, injectNavigator, injectPlatform, PLATFORM } from '../src/angular/index.js';
import { mountRemoteApp } from '../src/app/index.js';
import type { MountContext, MountedApp, RemoteApp } from '../src/app/index.js';
import { defineReactApp, RemoteAppView, useNavigator, usePlatform } from '../src/react/index.js';
import { createBrowserNavigator } from '../src/router/index.js';
import type { BrowserNavigator, Navigator } from '../src/router/index.js';
import type { Remotes } from '../src/runtime/index.js';
import { createStore } from '../src/store/index.js';
import {
	defineVueApp,
	useNavigator as useVueNavigator,
	usePlatform as useVuePlatform,
} from '../src/vue/index.js';
import { createNavigatorHistory } from '../src/vue-router/index.js';
import { resetUrl, settle } from './support/browser.js';

type FakePlatform = { name: string; theme: ReturnType<typeof createStore<string>> };

const fakePlatform = (name: string): FakePlatform => ({ name, theme: createStore('light') });

let navigator: BrowserNavigator;
const mounted: MountedApp<object>[] = [];

const newElement = () => document.body.appendChild(document.createElement('div'));

const mountApp = async (app: RemoteApp<object>, platform: unknown, target: Navigator = navigator) => {
	const element = newElement();
	const handle = await act(async () => app.mount({ element, navigator: target, platform, props: {}, onError: vi.fn() }));
	mounted.push(handle);
	await act(settle);
	return element;
};

const capture = (action: () => unknown): unknown => {
	try {
		action();
	} catch (error) {
		return error;
	}
	return undefined;
};

const expectOutsideError = (failure: unknown, hookName: string) => {
	expect(failure).toBeInstanceOf(Error);
	const message = failure instanceof Error ? failure.message : '';
	expect(message).toContain(hookName);
	expect(message).toContain('frontweave');
};

beforeEach(() => {
	resetUrl();
	navigator = createBrowserNavigator();
});

afterEach(async () => {
	cleanup();
	await act(async () => {
		for (const handle of mounted.splice(0)) {
			await handle.unmount();
		}
	});
	navigator.destroy();
	document.body.replaceChildren();
});

describe('React hooks', () => {
	const probe = () => {
		const platforms: unknown[] = [];
		const navigators: Navigator[] = [];
		const renders = vi.fn();
		const Leaf = () => {
			const platform = usePlatform() as FakePlatform;
			platforms.push(platform);
			navigators.push(useNavigator());
			renders();
			return <p>{platform.name}</p>;
		};
		const Middle = () => <Leaf />;
		const Root = () => (
			<section>
				<Middle />
			</section>
		);
		return { app: defineReactApp<object>(Root), platforms, navigators, renders };
	};

	it('returns the platform and navigator given at mount by identity, deep in the tree', async () => {
		const { app, platforms, navigators } = probe();
		const platform = fakePlatform('first');

		const element = await mountApp(app, platform);

		expect(element.textContent).toBe('first');
		expect(platforms.at(-1)).toBe(platform);
		expect(navigators.at(-1)).toBe(navigator);
	});

	it('keeps two simultaneous mounts with different platforms separate', async () => {
		const { app } = probe();

		const first = await mountApp(app, fakePlatform('first'));
		const second = await mountApp(app, fakePlatform('second'));

		expect(first.textContent).toBe('first');
		expect(second.textContent).toBe('second');
	});

	it.each<[string, () => unknown]>([
		['usePlatform', () => usePlatform()],
		['useNavigator', () => useNavigator()],
	])('%s throws outside an app mounted by frontweave', (hookName, hook) => {
		let failure: unknown;
		const Outside = () => {
			failure = capture(hook);
			return null;
		};

		render(<Outside />);

		expectOutsideError(failure, hookName);
	});

	it('does not re-render when a store inside the platform changes without useStore', async () => {
		const { app, renders } = probe();
		const platform = fakePlatform('first');
		await mountApp(app, platform);
		renders.mockClear();

		await act(async () => {
			platform.theme.set('dark');
			await settle();
		});

		expect(renders).not.toHaveBeenCalled();
	});
});

describe('Vue hooks', () => {
	const probe = () => {
		const platforms: unknown[] = [];
		const navigators: Navigator[] = [];
		const renders = vi.fn();
		const Leaf = defineComponent({
			setup() {
				const platform = useVuePlatform() as FakePlatform;
				platforms.push(platform);
				navigators.push(useVueNavigator());
				return () => {
					renders();
					return h('p', platform.name);
				};
			},
		});
		const Middle = defineComponent({ setup: () => () => h(Leaf) });
		const Root = defineComponent({ setup: () => () => h('section', [h(Middle)]) });
		return { app: defineVueApp<object>(Root), platforms, navigators, renders };
	};

	it('returns the platform and navigator given at mount by identity, deep in the tree', async () => {
		const { app, platforms, navigators } = probe();
		const platform = fakePlatform('first');

		const element = await mountApp(app, platform);

		expect(element.textContent).toBe('first');
		expect(platforms.at(-1)).toBe(platform);
		expect(navigators.at(-1)).toBe(navigator);
	});

	it('keeps two simultaneous mounts with different platforms separate', async () => {
		const { app } = probe();

		const first = await mountApp(app, fakePlatform('first'));
		const second = await mountApp(app, fakePlatform('second'));

		expect(first.textContent).toBe('first');
		expect(second.textContent).toBe('second');
	});

	it('gives the platform to the setup context and to the router guards installed by setup', async () => {
		const platform = fakePlatform('first');
		const contextPlatforms: unknown[] = [];
		const guardPlatforms: unknown[] = [];
		const Page = defineComponent({ setup: () => () => h('p', 'page') });
		const Root = defineComponent({ setup: () => () => h(RouterView) });
		const app = defineVueApp<object>(Root, {
			setup: (vueApp, context) => {
				contextPlatforms.push(context.platform);
				const router = createRouter({
					history: createNavigatorHistory(context.navigator),
					routes: [{ path: '/', component: Page }],
				});
				router.beforeEach(() => {
					guardPlatforms.push(useVuePlatform());
				});
				vueApp.use(router);
			},
		});

		const element = await mountApp(app, platform);

		await vi.waitFor(() => expect(element.textContent).toBe('page'));
		expect(contextPlatforms[0]).toBe(platform);
		expect(guardPlatforms[0]).toBe(platform);
	});

	it.each<[string, () => unknown]>([
		['usePlatform', () => useVuePlatform()],
		['useNavigator', () => useVueNavigator()],
	])('%s throws outside an app mounted by frontweave', (hookName, hook) => {
		vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		let failure: unknown;
		const Outside = defineComponent({
			setup() {
				failure = capture(hook);
				return () => null;
			},
		});
		const app = createApp(Outside);

		app.mount(newElement());
		app.unmount();

		expectOutsideError(failure, hookName);
		vi.restoreAllMocks();
	});

	it('does not re-render when a store inside the platform changes without useStore', async () => {
		const { app, renders } = probe();
		const platform = fakePlatform('first');
		await mountApp(app, platform);
		renders.mockClear();

		platform.theme.set('dark');
		await settle();

		expect(renders).not.toHaveBeenCalled();
	});
});

describe('Angular injectPlatform', () => {
	const probe = () => {
		const platforms: unknown[] = [];
		const tokens: unknown[] = [];
		const navigators: Navigator[] = [];
		const guarded: unknown[] = [];
		const renders = vi.fn();
		const Leaf = Component({ selector: 'mfe-leaf', template: '<p>{{ name() }}</p>' })(
			class {
				private readonly platform = injectPlatform() as FakePlatform;

				constructor() {
					platforms.push(this.platform);
					tokens.push(inject(PLATFORM));
					navigators.push(injectNavigator());
				}

				name() {
					renders();
					return this.platform.name;
				}
			},
		);
		const Page = Component({ selector: 'mfe-page', template: '<mfe-leaf />', imports: [Leaf] })(class {});
		const Root = Component({ selector: 'mfe-root', template: '<router-outlet />', imports: [RouterOutlet] })(class {});
		const guard = () => {
			guarded.push(injectPlatform());
			return true;
		};
		const app = defineAngularApp<object>(Root, {
			providers: [provideRouter([{ path: '', component: Page, canActivate: [guard] }])],
		});
		return { app, platforms, tokens, navigators, guarded, renders };
	};

	const rendered = (element: HTMLElement, text: string) => vi.waitFor(() => expect(element.textContent).toBe(text));

	it('returns the platform and navigator given at mount by identity, deep in the tree', async () => {
		const { app, platforms, tokens, navigators } = probe();
		const platform = fakePlatform('first');

		const element = await mountApp(app, platform);

		await rendered(element, 'first');
		expect(platforms[0]).toBe(platform);
		expect(tokens[0]).toBe(platform);
		expect(navigators[0]).toBe(navigator);
	});

	it('is callable synchronously in a canActivate guard on the first navigation', async () => {
		const { app, guarded } = probe();
		const platform = fakePlatform('first');

		const element = await mountApp(app, platform);

		await rendered(element, 'first');
		expect(guarded[0]).toBe(platform);
	});

	it('keeps two simultaneous mounts with different platforms separate', async () => {
		const { app, guarded } = probe();
		const firstPlatform = fakePlatform('first');
		const secondPlatform = fakePlatform('second');

		const first = await mountApp(app, firstPlatform);
		const second = await mountApp(app, secondPlatform);

		await rendered(first, 'first');
		await rendered(second, 'second');
		expect(guarded).toEqual([firstPlatform, secondPlatform]);
		expect(guarded[1]).toBe(secondPlatform);
	});

	it.each<[string, () => unknown]>([
		['injectPlatform', () => injectPlatform()],
		['injectNavigator', () => injectNavigator()],
	])('%s throws outside an app mounted by frontweave', (hookName, hook) => {
		const failure = capture(() => runInInjectionContext(Injector.create({ providers: [] }), hook));

		expectOutsideError(failure, hookName);
	});

	it('does not refresh the view when a store inside the platform changes without injectStore', async () => {
		const { app, renders } = probe();
		const platform = fakePlatform('first');
		const element = await mountApp(app, platform);
		await rendered(element, 'first');
		await settle();
		renders.mockClear();

		platform.theme.set('dark');
		await settle();
		await settle();

		expect(renders).not.toHaveBeenCalled();
	});
});

const contextRecorder = () => {
	const contexts: MountContext<object>[] = [];
	const unmount = vi.fn();
	const app: RemoteApp<object> = {
		mount: (context) => {
			contexts.push(context);
			return { update: () => undefined, unmount };
		},
	};
	return { app, contexts, unmount };
};

describe('mountRemoteApp platform', () => {
	it('forwards the platform to the remote by identity', async () => {
		const { app, contexts } = contextRecorder();
		const platform = fakePlatform('first');
		const onReady = vi.fn();

		const handle = mountRemoteApp<object>({
			container: newElement(),
			load: async () => app,
			navigator,
			platform,
			props: {},
			onReady,
			onError: vi.fn(),
		});
		await vi.waitFor(() => expect(onReady).toHaveBeenCalled());

		expect(contexts[0]?.platform).toBe(platform);
		handle.unmount();
	});
});

describe('RemoteAppView platform', () => {
	const setup = () => {
		const recorder = contextRecorder();
		const remotes: Remotes = { load: async <Module,>() => ({ default: recorder.app }) as Module };
		const view = (platform: unknown) => (
			<RemoteAppView remotes={remotes} remote='team' module='App' navigator={navigator} basePath='/' platform={platform} />
		);
		return { ...recorder, view };
	};

	it('forwards the platform to the remote by identity', async () => {
		const { view, contexts } = setup();
		const platform = fakePlatform('first');

		render(view(platform));
		await act(settle);

		expect(contexts).toHaveLength(1);
		expect(contexts[0]?.platform).toBe(platform);
	});

	it('remounts the remote when given a new platform identity', async () => {
		const { view, contexts, unmount } = setup();
		const second = fakePlatform('same');
		const rendered = render(view(fakePlatform('same')));
		await act(settle);

		rendered.rerender(view(second));
		await act(settle);

		expect(unmount).toHaveBeenCalledTimes(1);
		expect(contexts).toHaveLength(2);
		expect(contexts[1]?.platform).toBe(second);
	});

	it('does not remount on a re-render with the same platform', async () => {
		const { view, contexts, unmount } = setup();
		const platform = fakePlatform('first');
		const rendered = render(view(platform));
		await act(settle);

		rendered.rerender(view(platform));
		await act(settle);

		expect(unmount).not.toHaveBeenCalled();
		expect(contexts).toHaveLength(1);
	});
});
