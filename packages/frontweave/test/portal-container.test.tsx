import { act, cleanup, render } from '@testing-library/react';
import { useId } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, defineComponent, h, useId as useVueId } from 'vue';
import { mountRemoteApp } from '../src/app/index.js';
import type { MountContext, RemoteApp, RemoteAppMount } from '../src/app/index.js';
import { defineReactApp, RemoteAppView, RemoteWidget, usePortalContainer } from '../src/react/index.js';
import { createBrowserNavigator } from '../src/router/index.js';
import type { BrowserNavigator } from '../src/router/index.js';
import type { Remotes } from '../src/runtime/index.js';
import { defineVueApp, usePortalContainer as useVuePortalContainer } from '../src/vue/index.js';
import { deferred, resetUrl, settle } from './support/browser.js';

let navigator: BrowserNavigator;
const handles: RemoteAppMount<object>[] = [];

const newElement = (parent: HTMLElement = document.body) => parent.appendChild(document.createElement('div'));

const portals = () => [...document.querySelectorAll<HTMLElement>('[data-mfe-portal]')];

const newDialog = (role: string, parent: HTMLElement = document.body) => {
	const dialog = newElement(parent);
	dialog.setAttribute('role', role);
	return dialog;
};

const recorder = () => {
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

const portalOf = (contexts: MountContext<object>[], index = 0) => {
	const portal = contexts[index]?.portalContainer;
	if (!portal) {
		throw new Error('app not mounted');
	}
	return portal;
};

const start = async (app: RemoteApp<object>, container = newElement(), onPopupOpenChange?: (open: boolean) => void) => {
	const onReady = vi.fn();
	const onError = vi.fn();
	const handle = await act(async () =>
		mountRemoteApp<object>({
			container,
			load: async () => app,
			navigator,
			props: {},
			onReady,
			onError,
			onPopupOpenChange,
		}),
	);
	handles.push(handle);
	await act(async () => {
		await vi.waitFor(() => expect(onReady.mock.calls.length + onError.mock.calls.length).toBeGreaterThan(0));
	});
	expect(onError).not.toHaveBeenCalled();
	return handle;
};

const popup = () => document.createElement('div');

beforeEach(() => {
	resetUrl();
	navigator = createBrowserNavigator();
});

afterEach(async () => {
	cleanup();
	await act(async () => {
		for (const handle of handles.splice(0)) {
			handle.unmount();
		}
		await settle();
	});
	navigator.destroy();
	document.body.replaceChildren();
	vi.restoreAllMocks();
});

describe('portal container placement', () => {
	it('gives each mounted app its own marked element appended to the body', async () => {
		const { app, contexts } = recorder();

		await start(app);
		await start(app);

		const first = portalOf(contexts, 0);
		const second = portalOf(contexts, 1);
		expect(first).not.toBe(second);
		expect(first.parentElement).toBe(document.body);
		expect(second.parentElement).toBe(document.body);
		expect(first.hasAttribute('data-mfe-portal')).toBe(true);
		expect(second.hasAttribute('data-mfe-portal')).toBe(true);
		expect(portals()).toHaveLength(2);
	});

	it.each(['dialog', 'alertdialog'])('appends the element to the %s ancestor of the mount container', async (role) => {
		const { app, contexts } = recorder();
		const dialog = newDialog(role);

		await start(app, newElement(newElement(dialog)));

		expect(portalOf(contexts).parentElement).toBe(dialog);
	});

	it('picks the closest dialog ancestor when dialogs are nested', async () => {
		const { app, contexts } = recorder();
		const inner = newDialog('alertdialog', newDialog('dialog'));

		await start(app, newElement(inner));

		expect(portalOf(contexts).parentElement).toBe(inner);
	});
});

describe('portal container removal', () => {
	it('is removed on unmount', async () => {
		const { app, contexts } = recorder();
		const handle = await start(app);
		const portal = portalOf(contexts);

		handle.unmount();

		await vi.waitFor(() => expect(portal.isConnected).toBe(false));
		expect(portals()).toHaveLength(0);
	});

	it('is removed when unmounted during loading', async () => {
		const loading = deferred<RemoteApp<object>>();
		const handle = mountRemoteApp<object>({
			container: newElement(),
			load: () => loading.promise,
			navigator,
			props: {},
			onReady: vi.fn(),
			onError: vi.fn(),
		});

		handle.unmount();
		loading.resolve(recorder().app);
		await settle();

		expect(portals()).toHaveLength(0);
	});

	it.each<[string, () => Promise<RemoteApp<object>>]>([
		['load', () => Promise.reject(new Error('down'))],
		[
			'synchronous mount',
			async () => ({
				mount: () => {
					throw new Error('boom');
				},
			}),
		],
		['async mount', async () => ({ mount: () => Promise.reject(new Error('boom')) })],
	])('is removed when the %s fails', async (_, load) => {
		const onError = vi.fn();
		const dialog = newDialog('dialog');
		mountRemoteApp<object>({
			container: newElement(dialog),
			load,
			navigator,
			props: {},
			onReady: vi.fn(),
			onError,
		});

		await vi.waitFor(() => expect(onError).toHaveBeenCalled());
		await settle();

		expect(portals()).toHaveLength(0);
	});
});

describe('onPopupOpenChange', () => {
	const mounted = async () => {
		const { app, contexts } = recorder();
		const onPopupOpenChange = vi.fn<(open: boolean) => void>();
		const handle = await start(app, newElement(), onPopupOpenChange);
		return { handle, portal: portalOf(contexts), onPopupOpenChange };
	};

	const calls = (spy: { mock: { calls: [boolean][] } }) => spy.mock.calls.map(([open]) => open);

	it('reports true when the first popup appears and not again for a second one', async () => {
		const { portal, onPopupOpenChange } = await mounted();

		portal.appendChild(popup());
		await vi.waitFor(() => expect(calls(onPopupOpenChange)).toEqual([true]));
		portal.appendChild(popup());
		await settle();

		expect(calls(onPopupOpenChange)).toEqual([true]);
	});

	it('reports false only when the last popup is gone', async () => {
		const { portal, onPopupOpenChange } = await mounted();
		const first = portal.appendChild(popup());
		const second = portal.appendChild(popup());
		await vi.waitFor(() => expect(calls(onPopupOpenChange)).toEqual([true]));

		first.remove();
		await settle();
		expect(calls(onPopupOpenChange)).toEqual([true]);
		second.remove();

		await vi.waitFor(() => expect(calls(onPopupOpenChange)).toEqual([true, false]));
	});

	it('reports each new opening after a close', async () => {
		const { portal, onPopupOpenChange } = await mounted();
		const first = portal.appendChild(popup());
		await vi.waitFor(() => expect(calls(onPopupOpenChange)).toEqual([true]));
		first.remove();
		await vi.waitFor(() => expect(calls(onPopupOpenChange)).toEqual([true, false]));

		portal.appendChild(popup());

		await vi.waitFor(() => expect(calls(onPopupOpenChange)).toEqual([true, false, true]));
	});

	it('reports false on unmount while a popup is open', async () => {
		const { handle, portal, onPopupOpenChange } = await mounted();
		portal.appendChild(popup());
		await vi.waitFor(() => expect(calls(onPopupOpenChange)).toEqual([true]));

		handle.unmount();
		await vi.waitFor(() => expect(calls(onPopupOpenChange)).toEqual([true, false]));
		await settle();

		expect(calls(onPopupOpenChange)).toEqual([true, false]);
	});

	it('is never called when nothing was opened', async () => {
		const { handle, onPopupOpenChange } = await mounted();

		handle.unmount();
		await settle();

		expect(onPopupOpenChange).not.toHaveBeenCalled();
	});

	it('does not report false again on unmount after the popups were closed', async () => {
		const { handle, portal, onPopupOpenChange } = await mounted();
		const only = portal.appendChild(popup());
		await vi.waitFor(() => expect(calls(onPopupOpenChange)).toEqual([true]));
		only.remove();
		await vi.waitFor(() => expect(calls(onPopupOpenChange)).toEqual([true, false]));

		handle.unmount();
		await settle();

		expect(calls(onPopupOpenChange)).toEqual([true, false]);
	});
});

const capture = (action: () => unknown): unknown => {
	try {
		action();
	} catch (error) {
		return error;
	}
	return undefined;
};

const expectOutsideError = (failure: unknown) => {
	expect(failure).toBeInstanceOf(Error);
	const message = failure instanceof Error ? failure.message : '';
	expect(message).toContain('usePortalContainer');
	expect(message).toContain('frontweave');
};

describe('usePortalContainer', () => {
	it('returns the element of its own app in React', async () => {
		const seen: HTMLElement[] = [];
		const Probe = () => {
			seen.push(usePortalContainer());
			return null;
		};
		const app = defineReactApp<object>(Probe);

		await start(app);
		const first = seen.at(-1);
		await start(app);
		const second = seen.at(-1);

		expect(portals()).toHaveLength(2);
		expect(first).toBe(portals()[0]);
		expect(second).toBe(portals()[1]);
	});

	it('returns the element of its own app in Vue', async () => {
		const seen: HTMLElement[] = [];
		const app = defineVueApp<object>(
			defineComponent({
				setup() {
					seen.push(useVuePortalContainer());
					return () => null;
				},
			}),
		);

		await start(app);
		await start(app);

		expect(portals()).toHaveLength(2);
		expect(seen[0]).toBe(portals()[0]);
		expect(seen[1]).toBe(portals()[1]);
	});

	it('throws outside a remote app in React', () => {
		let failure: unknown;
		const Outside = () => {
			failure = capture(() => usePortalContainer());
			return null;
		};

		render(<Outside />);

		expectOutsideError(failure);
	});

	it('throws outside a remote app in Vue', () => {
		vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		let failure: unknown;
		const app = createApp(
			defineComponent({
				setup() {
					failure = capture(() => useVuePortalContainer());
					return () => null;
				},
			}),
		);

		app.mount(newElement());
		app.unmount();

		expectOutsideError(failure);
	});
});

describe.each(['RemoteWidget', 'RemoteAppView'] as const)('%s onPopupOpenChange', (kind) => {
	const setup = () => {
		const remote = recorder();
		const remotes: Remotes = { load: async <Module,>() => ({ default: remote.app }) as Module };
		const view = (onPopupOpenChange: (open: boolean) => void) =>
			kind === 'RemoteWidget' ? (
				<RemoteWidget
					remotes={remotes}
					remote='team'
					module='App'
					navigator={navigator}
					onPopupOpenChange={onPopupOpenChange}
				/>
			) : (
				<RemoteAppView
					remotes={remotes}
					remote='team'
					module='App'
					navigator={navigator}
					basePath='/'
					onPopupOpenChange={onPopupOpenChange}
				/>
			);
		return { ...remote, view };
	};

	it('reports popups of the remote app', async () => {
		const { view, contexts } = setup();
		const listener = vi.fn();
		render(view(listener));
		await act(settle);

		portalOf(contexts).appendChild(popup());

		await vi.waitFor(() => expect(listener).toHaveBeenCalledWith(true));
	});

	it('does not remount and calls the latest callback when the callback changes', async () => {
		const { view, contexts, unmount } = setup();
		const stale = vi.fn();
		const latest = vi.fn();
		const rendered = render(view(stale));
		await act(settle);

		rendered.rerender(view(latest));
		await act(settle);
		portalOf(contexts).appendChild(popup());

		await vi.waitFor(() => expect(latest).toHaveBeenCalledWith(true));
		expect(stale).not.toHaveBeenCalled();
		expect(unmount).not.toHaveBeenCalled();
		expect(contexts).toHaveLength(1);
	});

	it('reports the close to the callback given while the popup was open', async () => {
		const { view, contexts } = setup();
		const first = vi.fn();
		const latest = vi.fn();
		const rendered = render(view(first));
		await act(settle);
		const only = portalOf(contexts).appendChild(popup());
		await vi.waitFor(() => expect(first).toHaveBeenCalledWith(true));

		rendered.rerender(view(latest));
		only.remove();

		await vi.waitFor(() => expect(latest).toHaveBeenCalledWith(false));
		expect(first).not.toHaveBeenCalledWith(false);
	});
});

describe('useId across mounted apps', () => {
	it('differs between two React apps mounted together', async () => {
		const Probe = () => {
			const id = useId();
			return <p>{id}</p>;
		};
		const app = defineReactApp<object>(Probe);
		const first = newElement();
		const second = newElement();

		await start(app, first);
		await start(app, second);

		await vi.waitFor(() => expect(second.textContent).not.toBe(''));
		expect(first.textContent).not.toBe('');
		expect(first.textContent).not.toBe(second.textContent);
	});

	it('differs between two Vue apps mounted together', async () => {
		const app = defineVueApp<object>(
			defineComponent({
				setup() {
					const id = useVueId();
					return () => h('p', id);
				},
			}),
		);
		const first = newElement();
		const second = newElement();

		await start(app, first);
		await start(app, second);

		await vi.waitFor(() => expect(second.textContent).not.toBe(''));
		expect(first.textContent).not.toBe('');
		expect(first.textContent).not.toBe(second.textContent);
	});
});
