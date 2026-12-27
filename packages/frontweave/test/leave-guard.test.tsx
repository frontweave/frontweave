import '@angular/compiler';
import { Component, inject, Injector, runInInjectionContext, signal } from '@angular/core';
import { provideRouter, Router, RouterLink, RouterOutlet } from '@angular/router';
import { act, cleanup, fireEvent, render, renderHook, waitFor, within } from '@testing-library/react';
import { StrictMode, useState } from 'react';
import { Link, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, defineComponent, h, ref } from 'vue';
import { createRouter, RouterLink as VueRouterLink, RouterView } from 'vue-router';
import { injectLeaveGuard } from '../src/angular-router/index.js';
import { defineAngularApp } from '../src/angular/index.js';
import type { MountedApp, RemoteApp } from '../src/app/index.js';
import { NavigatorRouter } from '../src/react-router/index.js';
import { defineReactApp, useLeaveGuard, useNavigator } from '../src/react/index.js';
import { createBrowserNavigator } from '../src/router/index.js';
import type { BrowserNavigator, Navigator } from '../src/router/index.js';
import { useLeaveGuard as useVueLeaveGuard, useNavigator as useVueNavigator, defineVueApp } from '../src/vue/index.js';
import { createNavigatorHistory } from '../src/vue-router/index.js';
import { unloadPrevented } from './support/blockers.js';
import { currentUrl, resetUrl, settle } from './support/browser.js';

let navigator: BrowserNavigator;
const mounted: MountedApp<object>[] = [];

const ReactPage = () => {
	const appNavigator = useNavigator();
	const [text, setText] = useState('');
	const guard = useLeaveGuard(text !== '');
	return (
		<NavigatorRouter navigator={appNavigator}>
			<textarea aria-label='Note' value={text} onChange={(event) => setText(event.target.value)} />
			<Link to='/other'>to other</Link>
			<Link to='/?page=2'>to query</Link>
			<Routes>
				<Route path='/' element={<h2>home</h2>} />
				<Route path='/other' element={<h2>other</h2>} />
			</Routes>
			{guard.isBlocked && (
				<div role='alertdialog'>
					<button type='button' onClick={guard.cancel}>
						stay
					</button>
					<button type='button' onClick={guard.proceed}>
						leave
					</button>
				</div>
			)}
		</NavigatorRouter>
	);
};

const vueDialog = (guard: ReturnType<typeof useVueLeaveGuard>) =>
	guard.isBlocked.value
		? h('div', { role: 'alertdialog' }, [
				h('button', { type: 'button', onClick: guard.cancel }, 'stay'),
				h('button', { type: 'button', onClick: guard.proceed }, 'leave'),
			])
		: null;

const vueNote = (text: { value: string }) =>
	h('textarea', {
		'aria-label': 'Note',
		value: text.value,
		onInput: (event: Event) => {
			text.value = (event.target as HTMLTextAreaElement).value;
		},
	});

const VueRouted = defineComponent({
	setup() {
		const text = ref('');
		const guard = useVueLeaveGuard(() => text.value !== '');
		return () =>
			h('section', [
				vueNote(text),
				h(VueRouterLink, { to: '/other' }, () => 'to other'),
				h(VueRouterLink, { to: '/?page=2' }, () => 'to query'),
				h(RouterView),
				vueDialog(guard),
			]);
	},
});

const vueRoutedApp = () =>
	defineVueApp<object>(VueRouted, {
		setup: (app, context) => {
			app.use(
				createRouter({
					history: createNavigatorHistory(context.navigator),
					routes: [
						{ path: '/', component: { render: () => h('h2', 'home') } },
						{ path: '/other', component: { render: () => h('h2', 'other') } },
					],
				}),
			);
		},
	});

const VuePlain = defineComponent({
	setup() {
		const appNavigator = useVueNavigator();
		const text = ref('');
		const path = ref(appNavigator.path);
		appNavigator.subscribe((update) => {
			path.value = update.path;
		});
		const guard = useVueLeaveGuard(() => text.value !== '');
		return () =>
			h('section', [
				vueNote(text),
				h('button', { type: 'button', onClick: () => appNavigator.push('/other') }, 'to other'),
				h('button', { type: 'button', onClick: () => appNavigator.push('/?page=2') }, 'to query'),
				h('h2', path.value.startsWith('/other') ? 'other' : 'home'),
				vueDialog(guard),
			]);
	},
});

const angularApp = () => {
	const Home = Component({ selector: 'mfe-home', template: '<h2>home</h2>' })(class {});
	const Other = Component({ selector: 'mfe-other', template: '<h2>other</h2>' })(class {});
	const Root = Component({
		selector: 'mfe-guarded',
		template: `
			<textarea aria-label="Note" (input)="type($event)"></textarea>
			<a routerLink="/other">to other</a>
			<a routerLink="/" [queryParams]="{ page: 2 }">to query</a>
			<router-outlet />
			@if (guard.isBlocked()) {
				<div role="alertdialog">
					<button type="button" (click)="guard.cancel()">stay</button>
					<button type="button" (click)="guard.proceed()">leave</button>
				</div>
			}
		`,
		imports: [RouterOutlet, RouterLink],
	})(
		class {
			readonly router = inject(Router);
			readonly text = signal('');
			readonly guard = injectLeaveGuard(() => this.text() !== '');

			type(event: Event) {
				this.text.set((event.target as HTMLTextAreaElement).value);
			}
		},
	);
	return defineAngularApp<object>(Root, {
		providers: [
			provideRouter([
				{ path: '', component: Home },
				{ path: 'other', component: Other },
			]),
		],
	});
};

const frameworks: [string, () => RemoteApp<object>][] = [
	['React', () => defineReactApp<object>(ReactPage)],
	[
		'React in StrictMode',
		() =>
			defineReactApp<object>(() => (
				<StrictMode>
					<ReactPage />
				</StrictMode>
			)),
	],
	['Vue with vue-router', vueRoutedApp],
	['Vue without router', () => defineVueApp<object>(VuePlain)],
	['Angular with @angular/router', angularApp],
];

const mountApp = async (app: RemoteApp<object>) => {
	const element = document.body.appendChild(document.createElement('div'));
	const handle = await act(async () =>
		app.mount({ element, navigator: navigator.scope('/x'), platform: {}, props: {}, onError: vi.fn() }),
	);
	mounted.push(handle);
	const view = within(element);
	await waitFor(() => expect(view.getByRole('heading').textContent).toBe('home'));
	const unmount = async () => {
		mounted.splice(mounted.indexOf(handle), 1);
		await act(async () => handle.unmount());
	};
	return { element, view, unmount };
};

type Screen = Awaited<ReturnType<typeof mountApp>>;

const idle = async () => {
	await act(async () => {
		for (let turn = 0; turn < 10; turn += 1) {
			await settle();
		}
	});
};

const type = async ({ view }: Screen, value: string) => {
	await act(async () => {
		fireEvent.input(view.getByRole('textbox'), { target: { value } });
		await settle();
	});
};

const activate = async (action: () => void) => {
	await act(async () => {
		action();
		await settle();
	});
};

const clickLink = ({ view }: Screen, name: string) => activate(() => fireEvent.click(view.getByText(name)));

const shows = async ({ view }: Screen, url: string, page: string) => {
	await waitFor(() => {
		expect(currentUrl()).toBe(url);
		expect(view.getByRole('heading').textContent).toBe(page);
	});
};

const dialog = ({ view }: Screen) => view.queryByRole('alertdialog');

const asked = (screen: Screen) => waitFor(() => expect(dialog(screen)).not.toBeNull());

const answer = async (screen: Screen, name: 'stay' | 'leave') => {
	await activate(() => fireEvent.click(screen.view.getByRole('button', { name })));
	await waitFor(() => expect(dialog(screen)).toBeNull());
};

const attempts: [string, (screen: Screen) => Promise<void>, string, string, () => Promise<void>][] = [
	['an internal link', (screen) => clickLink(screen, 'to other'), '/x/other', 'other', async () => undefined],
	['a push from the shell', () => activate(() => navigator.push('/x/other')), '/x/other', 'other', async () => undefined],
];

beforeEach(() => {
	resetUrl('/x');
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
	await idle();
	document.body.replaceChildren();
});

describe.each(frameworks)('leave guard in %s', (_, createGuardedApp) => {
	it.each(attempts)('asks on %s, and stay keeps the page, URL and text', async (_name, attempt) => {
		const screen = await mountApp(createGuardedApp());
		await type(screen, 'draft');

		await attempt(screen);
		await asked(screen);
		expect(currentUrl()).toBe('/x');
		await answer(screen, 'stay');
		await idle();

		await shows(screen, '/x', 'home');
		expect((screen.view.getByRole('textbox') as HTMLTextAreaElement).value).toBe('draft');
	});

	it.each(attempts)('goes to the asked page on leave after %s', async (_name, attempt, url, page) => {
		const screen = await mountApp(createGuardedApp());
		await type(screen, 'draft');
		await attempt(screen);
		await asked(screen);

		await answer(screen, 'leave');

		await shows(screen, url, page);
		await idle();
		expect(dialog(screen)).toBeNull();
	});

	it('blocks the browser Back button, stays on stay and goes back on leave', async () => {
		const screen = await mountApp(createGuardedApp());
		await clickLink(screen, 'to other');
		await shows(screen, '/x/other', 'other');
		await type(screen, 'draft');

		await activate(() => history.back());
		await asked(screen);
		await shows(screen, '/x/other', 'other');
		await answer(screen, 'stay');
		await idle();
		await shows(screen, '/x/other', 'other');

		await activate(() => history.back());
		await asked(screen);
		await answer(screen, 'leave');

		await shows(screen, '/x', 'home');
	});

	it('never asks while not dirty', async () => {
		const screen = await mountApp(createGuardedApp());
		await type(screen, 'draft');
		await type(screen, '');

		await clickLink(screen, 'to other');
		await shows(screen, '/x/other', 'other');
		await activate(() => history.back());
		await shows(screen, '/x', 'home');
		await activate(() => navigator.push('/x/other'));
		await shows(screen, '/x/other', 'other');

		expect(dialog(screen)).toBeNull();
	});

	it('does not ask when only the query changes', async () => {
		const screen = await mountApp(createGuardedApp());
		await type(screen, 'draft');

		await clickLink(screen, 'to query');

		await shows(screen, '/x?page=2', 'home');
		expect(dialog(screen)).toBeNull();
	});

	it('replaces the waiting navigation with a new attempt', async () => {
		const screen = await mountApp(createGuardedApp());
		await type(screen, 'draft');
		await clickLink(screen, 'to other');
		await asked(screen);

		await activate(() => navigator.push('/elsewhere'));
		await asked(screen);
		expect(screen.view.getAllByRole('alertdialog')).toHaveLength(1);
		await answer(screen, 'leave');
		await idle();

		expect(currentUrl()).toBe('/elsewhere');
	});

	it('cancels the waiting navigation and stops blocking when unmounted', async () => {
		const screen = await mountApp(createGuardedApp());
		await type(screen, 'draft');
		expect(unloadPrevented()).toBe(true);
		await activate(() => navigator.push('/elsewhere'));
		await asked(screen);

		await screen.unmount();
		await idle();
		expect(currentUrl()).toBe('/x');
		expect(unloadPrevented()).toBe(false);
		await activate(() => navigator.push('/after'));

		expect(currentUrl()).toBe('/after');
	});
});

describe('useLeaveGuard outside an app', () => {
	it('uses the navigator option, as the shell does', () => {
		const { result } = renderHook(() => useLeaveGuard(true, { navigator }));

		act(() => navigator.push('/elsewhere'));
		expect(result.current.isBlocked).toBe(true);
		expect(currentUrl()).toBe('/x');
		act(() => result.current.proceed());

		expect(result.current.isBlocked).toBe(false);
		expect(currentUrl()).toBe('/elsewhere');
	});

	it('throws the outside app error without a navigator', () => {
		vi.spyOn(console, 'error').mockImplementation(() => undefined);
		const Outside = () => {
			useLeaveGuard(false);
			return null;
		};

		expect(() => render(<Outside />)).toThrow(/useLeaveGuard.*frontweave|frontweave.*useLeaveGuard/s);
		vi.restoreAllMocks();
	});

	it('throws the outside app error for Vue', () => {
		vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		let failure: unknown;
		const app = createApp(
			defineComponent({
				setup() {
					try {
						useVueLeaveGuard(false);
					} catch (error) {
						failure = error;
					}
					return () => null;
				},
			}),
		);

		app.mount(document.createElement('div'));
		app.unmount();

		expect(String(failure)).toContain('frontweave');
		vi.restoreAllMocks();
	});

	it('throws the outside app error for Angular', () => {
		const call = () => runInInjectionContext(Injector.create({ providers: [] }), () => injectLeaveGuard(() => true));

		expect(call).toThrow(/injectLeaveGuard/);
		expect(call).toThrow(/frontweave/);
	});
});
