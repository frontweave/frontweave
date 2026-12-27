import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { builtinEnvironments } from 'vitest/runtime';
import { mountStandalone } from '../src/app/index.js';
import type { MountContext, MountedApp, RemoteApp } from '../src/app/index.js';

type Props = { name?: string };

let teardown: () => void | PromiseLike<void> = () => undefined;

beforeAll(async () => {
	const environment = await builtinEnvironments.jsdom.setup(globalThis, {
		jsdom: { url: 'http://localhost:3000/' },
	});
	teardown = () => environment.teardown(globalThis);
});

afterAll(async () => {
	await teardown();
});

const documentListeners: Parameters<Document['addEventListener']>[] = [];

beforeEach(() => {
	history.replaceState(null, '', '/');
	const addEventListener = document.addEventListener.bind(document);
	vi.spyOn(document, 'addEventListener').mockImplementation((...listener) => {
		documentListeners.push(listener);
		addEventListener(...listener);
	});
});

afterEach(() => {
	for (const listener of documentListeners.splice(0)) {
		document.removeEventListener(...listener);
	}
	vi.restoreAllMocks();
	document.body.replaceChildren();
});

const addElement = (id: string) => {
	const element = document.body.appendChild(document.createElement('div'));
	element.id = id;
	return element;
};

const fakeApp = () => {
	const contexts: MountContext<Props>[] = [];
	const update = vi.fn<(props: Props) => void>();
	const unmount = vi.fn<() => void>();
	const app: RemoteApp<Props> = {
		mount: (context): MountedApp<Props> => {
			contexts.push(context);
			context.element.textContent = 'mounted';
			return { update, unmount };
		},
	};
	return { app, contexts, update, unmount };
};

const mounted = async (contexts: MountContext<Props>[]) => {
	await vi.waitFor(() => expect(contexts).toHaveLength(1));
	const [context] = contexts;
	if (context === undefined) {
		throw new Error('not mounted');
	}
	return context;
};

describe('mountStandalone', () => {
	it('mounts the app in #root with empty props', async () => {
		const root = addElement('root');
		const { app, contexts } = fakeApp();

		mountStandalone(app);
		const context = await mounted(contexts);

		expect(root.contains(context.element)).toBe(true);
		expect(context.props).toEqual({});
	});

	it('mounts in the given container', async () => {
		const root = addElement('root');
		const other = addElement('other');
		const { app, contexts } = fakeApp();

		mountStandalone(app, { container: other });
		const context = await mounted(contexts);

		expect(other.contains(context.element)).toBe(true);
		expect(root.textContent).toBe('');
	});

	it('passes the platform and the props to the app', async () => {
		addElement('root');
		const { app, contexts } = fakeApp();
		const platform = { user: 'ada' };

		mountStandalone(app, { platform, props: { name: 'first' } });
		const context = await mounted(contexts);

		expect(context.platform).toBe(platform);
		expect(context.props).toEqual({ name: 'first' });
	});

	it('gives the app a navigator bound to the browser url', async () => {
		addElement('root');
		history.replaceState(null, '', '/start');
		const { app, contexts } = fakeApp();

		mountStandalone(app);
		const { navigator } = await mounted(contexts);

		expect(navigator.path).toBe('/start');
		navigator.push('/next');
		expect(location.pathname).toBe('/next');
	});

	it('turns a link click into a navigation', async () => {
		const root = addElement('root');
		const { app, contexts } = fakeApp();
		mountStandalone(app);
		const { element, navigator } = await mounted(contexts);
		const listener = vi.fn();
		navigator.subscribe(listener);
		const link = element.appendChild(document.createElement('a'));
		link.href = '/example';
		const click = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });

		link.dispatchEvent(click);

		expect(root.contains(link)).toBe(true);
		expect(click.defaultPrevented).toBe(true);
		expect(listener).toHaveBeenCalled();
		expect(location.pathname).toBe('/example');
	});

	it('returns the mount of the app, which updates and unmounts it', async () => {
		addElement('root');
		const { app, contexts, update, unmount } = fakeApp();

		const handle = mountStandalone(app);
		const { element } = await mounted(contexts);
		handle.update({ name: 'second' });
		handle.unmount();

		expect(update).toHaveBeenCalledWith({ name: 'second' });
		expect(unmount).toHaveBeenCalledTimes(1);
		expect(element.isConnected).toBe(false);
	});

	it('reports a mount failure to console.error by default', async () => {
		addElement('root');
		const report = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		const failure = new Error('broken');

		mountStandalone({
			mount: () => {
				throw failure;
			},
		});

		await vi.waitFor(() => expect(report).toHaveBeenCalled());
		expect(report.mock.calls.flat()).toContain(failure);
	});

	it('reports a mount failure to onError when given', async () => {
		addElement('root');
		const onError = vi.fn<(error: unknown) => void>();
		const failure = new Error('broken');

		mountStandalone(
			{
				mount: () => {
					throw failure;
				},
			},
			{ onError },
		);

		await vi.waitFor(() => expect(onError).toHaveBeenCalledWith(failure));
	});

	it('fails when there is no #root and no container', () => {
		const { app } = fakeApp();

		expect(() => mountStandalone(app)).toThrow(/root|container/i);
	});
});
