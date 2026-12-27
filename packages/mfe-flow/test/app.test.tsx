import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountRemoteApp } from '../src/app/index.js';
import type { MountContext, MountedApp, RemoteApp } from '../src/app/index.js';
import { createBrowserNavigator } from '../src/router/index.js';
import type { BrowserNavigator } from '../src/router/index.js';
import { deferred, resetUrl, settle } from './support/browser.js';

type Props = { name: string };

let navigator: BrowserNavigator;
let container: HTMLDivElement;

beforeEach(() => {
	resetUrl();
	navigator = createBrowserNavigator();
	container = document.body.appendChild(document.createElement('div'));
});

afterEach(() => {
	navigator.destroy();
	document.body.replaceChildren();
});

const fakeApp = (mounting?: Promise<void>) => {
	const contexts: MountContext<Props>[] = [];
	const applied: string[] = [];
	const update = vi.fn((props: Props) => {
		applied.push(props.name);
	});
	const unmount = vi.fn();
	const mount = vi.fn((context: MountContext<Props>): MountedApp<Props> | Promise<MountedApp<Props>> => {
		contexts.push(context);
		applied.push(context.props.name);
		const mounted = { update, unmount };
		return mounting ? mounting.then(() => mounted) : mounted;
	});
	return { app: { mount } satisfies RemoteApp<Props>, mount, update, unmount, contexts, applied };
};

const start = (load: () => Promise<RemoteApp<Props>>) => {
	const onReady = vi.fn();
	const onError = vi.fn<(error: unknown) => void>();
	const handle = mountRemoteApp<Props>({ container, load, navigator, props: { name: 'first' }, onReady, onError });
	return { handle, onReady, onError };
};

describe('mountRemoteApp mounting', () => {
	it('mounts into a child of the container with the navigator and props, then reports ready once', async () => {
		const { app, contexts } = fakeApp();

		const { onReady, onError } = start(async () => app);
		await vi.waitFor(() => expect(onReady).toHaveBeenCalledTimes(1));

		expect(contexts[0]?.element.parentElement).toBe(container);
		contexts[0]?.navigator.push('/moved');
		expect(navigator.path).toBe('/moved');
		expect(contexts[0]?.props).toEqual({ name: 'first' });
		expect(onError).not.toHaveBeenCalled();
	});

	it('reports ready only once an async mount has resolved', async () => {
		const mounting = deferred();
		const { app, mount } = fakeApp(mounting.promise);
		const { onReady } = start(async () => app);
		await vi.waitFor(() => expect(mount).toHaveBeenCalled());
		await settle();
		expect(onReady).not.toHaveBeenCalled();

		mounting.resolve();

		await vi.waitFor(() => expect(onReady).toHaveBeenCalledTimes(1));
	});

	it('uses a fresh child element for each mount', async () => {
		const { app, contexts } = fakeApp();
		const first = start(async () => app);
		await vi.waitFor(() => expect(first.onReady).toHaveBeenCalled());
		first.handle.unmount();

		const second = start(async () => app);
		await vi.waitFor(() => expect(second.onReady).toHaveBeenCalled());

		expect(contexts[1]?.element).not.toBe(contexts[0]?.element);
		expect(container.children).toHaveLength(1);
	});

	it('forwards new props to the mounted app', async () => {
		const { app, update } = fakeApp();
		const { handle, onReady } = start(async () => app);
		await vi.waitFor(() => expect(onReady).toHaveBeenCalled());

		handle.update({ name: 'second' });

		expect(update).toHaveBeenLastCalledWith({ name: 'second' });
	});

	it('forwards an error reported by the running app', async () => {
		const { app, contexts } = fakeApp();
		const { onReady, onError } = start(async () => app);
		await vi.waitFor(() => expect(onReady).toHaveBeenCalled());
		const failure = new Error('runtime');

		contexts[0]?.onError(failure);

		expect(onError).toHaveBeenCalledWith(failure);
	});
});

describe('mountRemoteApp lifecycle races', () => {
	it('applies the latest props when updated during loading', async () => {
		const loading = deferred<RemoteApp<Props>>();
		const { app, applied } = fakeApp();
		const { handle, onReady } = start(() => loading.promise);

		handle.update({ name: 'second' });
		handle.update({ name: 'third' });
		loading.resolve(app);
		await vi.waitFor(() => expect(onReady).toHaveBeenCalled());

		expect(applied.at(-1)).toBe('third');
		expect(applied).not.toContain('second');
	});

	it('applies the latest props when updated during an async mount', async () => {
		const mounting = deferred();
		const { app, mount, applied } = fakeApp(mounting.promise);
		const { handle, onReady } = start(async () => app);
		await vi.waitFor(() => expect(mount).toHaveBeenCalled());

		handle.update({ name: 'second' });
		mounting.resolve();
		await vi.waitFor(() => expect(onReady).toHaveBeenCalled());

		expect(applied.at(-1)).toBe('second');
	});

	it('never mounts when unmounted during loading', async () => {
		const loading = deferred<RemoteApp<Props>>();
		const { app, mount } = fakeApp();
		const { handle, onReady, onError } = start(() => loading.promise);

		handle.unmount();
		expect(container.children).toHaveLength(0);
		loading.resolve(app);
		await settle();

		expect(mount).not.toHaveBeenCalled();
		expect(onReady).not.toHaveBeenCalled();
		expect(onError).not.toHaveBeenCalled();
	});

	it('unmounts as soon as mounted when unmounted during an async mount', async () => {
		const mounting = deferred();
		const { app, mount, unmount } = fakeApp(mounting.promise);
		const { handle, onReady, onError } = start(async () => app);
		await vi.waitFor(() => expect(mount).toHaveBeenCalled());

		handle.unmount();
		expect(container.children).toHaveLength(0);
		expect(unmount).not.toHaveBeenCalled();
		mounting.resolve();
		await settle();

		expect(unmount).toHaveBeenCalledTimes(1);
		expect(onReady).not.toHaveBeenCalled();
		expect(onError).not.toHaveBeenCalled();
	});

	it('unmounts a mounted app once and removes its element immediately', async () => {
		const { app, unmount } = fakeApp();
		unmount.mockReturnValue(new Promise(() => undefined));
		const { handle, onReady } = start(async () => app);
		await vi.waitFor(() => expect(onReady).toHaveBeenCalled());

		handle.unmount();
		expect(container.children).toHaveLength(0);
		handle.unmount();
		await settle();

		expect(unmount).toHaveBeenCalledTimes(1);
	});

	it('makes the navigator of an unmounted app inert, scopes included', async () => {
		const { app, contexts } = fakeApp();
		const { handle, onReady } = start(async () => app);
		await vi.waitFor(() => expect(onReady).toHaveBeenCalledTimes(1));
		const remoteNavigator = contexts[0]?.navigator;
		const scoped = remoteNavigator?.scope('/inside');
		const listener = vi.fn();
		remoteNavigator?.subscribe(listener);

		handle.unmount();
		navigator.push('/elsewhere');
		remoteNavigator?.push('/late');
		remoteNavigator?.replace('/late');
		scoped?.push('/late');

		expect(navigator.path).toBe('/elsewhere');
		expect(listener).not.toHaveBeenCalled();
	});

	it('ignores updates after unmount', async () => {
		const { app, update } = fakeApp();
		const { handle, onReady } = start(async () => app);
		await vi.waitFor(() => expect(onReady).toHaveBeenCalled());
		handle.unmount();

		handle.update({ name: 'late' });
		await settle();

		expect(update).not.toHaveBeenCalled();
	});

	it('does not report an error raised by the app after unmount', async () => {
		const { app, contexts } = fakeApp();
		const { handle, onReady, onError } = start(async () => app);
		await vi.waitFor(() => expect(onReady).toHaveBeenCalled());
		handle.unmount();

		contexts[0]?.onError(new Error('late'));
		await settle();

		expect(onError).not.toHaveBeenCalled();
	});

	it('does not report a load failure that happens after unmount', async () => {
		const loading = deferred<RemoteApp<Props>>();
		const { handle, onError } = start(() => loading.promise);

		handle.unmount();
		loading.reject(new Error('down'));
		await settle();

		expect(onError).not.toHaveBeenCalled();
	});

	it('does not report a mount failure that happens after unmount', async () => {
		const mounting = deferred();
		const { app, mount } = fakeApp(mounting.promise);
		const { handle, onError } = start(async () => app);
		await vi.waitFor(() => expect(mount).toHaveBeenCalled());

		handle.unmount();
		mounting.reject(new Error('boom'));
		await settle();

		expect(onError).not.toHaveBeenCalled();
	});
});

describe('mountRemoteApp failures', () => {
	const failure = new Error('broken');

	it.each<[string, () => Promise<RemoteApp<Props>>]>([
		['load', () => Promise.reject(failure)],
		[
			'synchronous mount',
			async () => ({
				mount: () => {
					throw failure;
				},
			}),
		],
		['async mount', async () => ({ mount: () => Promise.reject(failure) })],
	])('removes the element and reports a %s failure once', async (_, load) => {
		const { onReady, onError } = start(load);

		await vi.waitFor(() => expect(onError).toHaveBeenCalled());
		await settle();

		expect(onError).toHaveBeenCalledTimes(1);
		expect(onError).toHaveBeenCalledWith(failure);
		expect(onReady).not.toHaveBeenCalled();
		expect(container.children).toHaveLength(0);
	});
});
