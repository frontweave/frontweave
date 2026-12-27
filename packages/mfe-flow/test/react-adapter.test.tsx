import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MountContext, RemoteApp } from '../src/app/index.js';
import { defineReactApp, RemoteAppView } from '../src/react/index.js';
import type { RemoteErrorProps } from '../src/react/index.js';
import { createBrowserNavigator } from '../src/router/index.js';
import type { BrowserNavigator, Navigator } from '../src/router/index.js';
import type { Remotes } from '../src/runtime/index.js';
import { deferred, resetUrl, settle } from './support/browser.js';

type Props = { name: string };

let navigator: BrowserNavigator;
const load = vi.fn<(remote: string, module: string) => Promise<unknown>>();
const remotes: Remotes = {
	load: <Module,>(remote: string, module: string) => load(remote, module) as Promise<Module>,
};

const Greeting = ({ name, navigator: scoped }: Props & { navigator: Navigator }) => {
	const [count, setCount] = useState(0);
	return (
		<>
			<p>Hello {name}</p>
			<p>Path {scoped.path}</p>
			<button type='button' onClick={() => setCount(count + 1)}>
				Count {count}
			</button>
		</>
	);
};

const CustomError = ({ error, retry }: RemoteErrorProps) => (
	<div>
		<p>Custom: {error instanceof Error ? error.message : String(error)}</p>
		<button type='button' onClick={retry}>
			Again
		</button>
	</div>
);

const trackedApp = () => {
	const inner = defineReactApp<Props>(Greeting);
	const update = vi.fn<(props: Props) => void>();
	const unmount = vi.fn<() => void>();
	const mount = vi.fn(async (context: MountContext<Props>) => {
		const mounted = await inner.mount(context);
		return {
			update: (props: Props) => {
				update(props);
				mounted.update(props);
			},
			unmount: () => {
				unmount();
				return mounted.unmount();
			},
		};
	});
	return { app: { mount } as RemoteApp<Props>, mount, update, unmount };
};

type ViewOptions = { remote?: string; module?: string; basePath?: string; target?: Navigator; name?: string };

const view = ({ remote = 'team', module = 'App', basePath = '/team', target = navigator, name = 'Antsa' }: ViewOptions = {}) => (
	<RemoteAppView
		remotes={remotes}
		remote={remote}
		module={module}
		navigator={target}
		basePath={basePath}
		props={{ name }}
		loading={<p>Loading remote</p>}
		error={CustomError}
	/>
);

const flush = () => act(settle);

beforeEach(() => {
	resetUrl('/team/2');
	navigator = createBrowserNavigator();
	load.mockReset();
	vi.spyOn(console, 'error');
});

afterEach(async () => {
	cleanup();
	await settle();
	navigator.destroy();
	document.body.replaceChildren();
	vi.restoreAllMocks();
});

describe('defineReactApp', () => {
	const mountApp = async (app: RemoteApp<Props>, onError = vi.fn()) => {
		const element = document.body.appendChild(document.createElement('div'));
		const mounted = await act(async () => app.mount({ element, navigator, props: { name: 'Antsa' }, onError }));
		return { element, mounted, onError };
	};

	it('renders the component with its props and navigator', async () => {
		const { element } = await mountApp(defineReactApp<Props>(Greeting));

		expect(element.textContent).toContain('Hello Antsa');
		expect(element.textContent).toContain('Path /team/2');
	});

	it('re-renders on update and keeps the component state', async () => {
		const { mounted } = await mountApp(defineReactApp<Props>(Greeting));
		fireEvent.click(screen.getByRole('button', { name: 'Count 0' }));

		await act(async () => mounted.update({ name: 'Noor' }));

		expect(screen.getByText('Hello Noor')).toBeTruthy();
		expect(screen.getByRole('button', { name: 'Count 1' })).toBeTruthy();
	});

	it('reports an uncaught render error to onError', async () => {
		const failure = new Error('render crash');
		const Crashing = (): never => {
			throw failure;
		};
		const onError = vi.fn();
		const element = document.body.appendChild(document.createElement('div'));
		vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', false);

		await defineReactApp<Props>(Crashing).mount({ element, navigator, props: { name: 'Antsa' }, onError });

		await vi.waitFor(() => expect(onError).toHaveBeenCalledWith(failure));
		vi.unstubAllGlobals();
	});

	it('empties the element once unmounted', async () => {
		const { element, mounted } = await mountApp(defineReactApp<Props>(Greeting));

		await act(async () => {
			await mounted.unmount();
		});

		expect(element.textContent).toBe('');
	});

	it('can be unmounted while another root is rendering without a React error', async () => {
		const { mounted, element } = await mountApp(defineReactApp<Props>(Greeting));
		const Unmounter = () => {
			useState(() => mounted.unmount());
			return null;
		};

		render(<Unmounter />);
		await flush();

		expect(element.textContent).toBe('');
		expect(console.error).not.toHaveBeenCalled();
	});
});

describe('RemoteAppView', () => {
	it('shows loading, then mounts the default export of the requested module scoped to the base path', async () => {
		const loading = deferred<unknown>();
		load.mockReturnValue(loading.promise);
		render(view());
		expect(screen.getByText('Loading remote')).toBeTruthy();

		loading.resolve({ default: trackedApp().app });
		await flush();

		expect(load).toHaveBeenCalledWith('team', 'App');
		expect(screen.getByText('Hello Antsa')).toBeTruthy();
		expect(screen.getByText('Path /2')).toBeTruthy();
		expect(screen.queryByText('Loading remote')).toBeNull();
	});

	it('updates on a props change without remounting', async () => {
		const tracked = trackedApp();
		load.mockResolvedValue({ default: tracked.app });
		const rendered = render(view());
		await flush();
		fireEvent.click(screen.getByRole('button', { name: 'Count 0' }));

		rendered.rerender(view({ name: 'Noor' }));
		await flush();

		expect(screen.getByText('Hello Noor')).toBeTruthy();
		expect(screen.getByRole('button', { name: 'Count 1' })).toBeTruthy();
		expect(tracked.mount).toHaveBeenCalledTimes(1);
		expect(load).toHaveBeenCalledTimes(1);
	});

	it('does not update when the props are shallowly equal', async () => {
		const tracked = trackedApp();
		load.mockResolvedValue({ default: tracked.app });
		const rendered = render(view());
		await flush();
		tracked.update.mockClear();

		rendered.rerender(view());
		await flush();

		expect(tracked.update).not.toHaveBeenCalled();
	});

	it.each<[string, () => ViewOptions]>([
		['remote', () => ({ remote: 'orders' })],
		['module', () => ({ module: 'Other' })],
		['base path', () => ({ basePath: '/' })],
		['navigator', () => ({ target: navigator.scope('/') })],
	])('remounts when the %s changes', async (_, changed) => {
		const tracked = trackedApp();
		load.mockResolvedValue({ default: tracked.app });
		const rendered = render(view());
		await flush();

		rendered.rerender(view(changed()));
		await flush();

		expect(tracked.mount).toHaveBeenCalledTimes(2);
		expect(tracked.unmount).toHaveBeenCalledTimes(1);
		expect(screen.getAllByText('Hello Antsa')).toHaveLength(1);
	});

	it('does not mount a stale load that resolves after the remote changed', async () => {
		const stale = deferred<unknown>();
		const staleApp = trackedApp();
		const freshApp = trackedApp();
		load.mockImplementation((remote) => (remote === 'team' ? stale.promise : Promise.resolve({ default: freshApp.app })));
		const rendered = render(view());
		await flush();
		rendered.rerender(view({ remote: 'orders' }));
		await flush();

		stale.resolve({ default: staleApp.app });
		await flush();

		expect(staleApp.mount).not.toHaveBeenCalled();
		expect(screen.getAllByText('Hello Antsa')).toHaveLength(1);
	});

	it('never mounts when removed during loading', async () => {
		const loading = deferred<unknown>();
		const tracked = trackedApp();
		load.mockReturnValue(loading.promise);
		const rendered = render(view());

		rendered.unmount();
		loading.resolve({ default: tracked.app });
		await flush();

		expect(tracked.mount).not.toHaveBeenCalled();
	});

	it('unmounts the app when removed, without a React error', async () => {
		const tracked = trackedApp();
		load.mockResolvedValue({ default: tracked.app });
		const rendered = render(view());
		await flush();

		rendered.unmount();
		await flush();

		expect(tracked.unmount).toHaveBeenCalledTimes(1);
		expect(document.body.textContent).toBe('');
		expect(console.error).not.toHaveBeenCalled();
	});

	it('keeps exactly one app alive under StrictMode', async () => {
		const tracked = trackedApp();
		load.mockResolvedValue({ default: tracked.app });

		render(<StrictMode>{view()}</StrictMode>);
		await flush();

		expect(screen.getAllByText('Hello Antsa')).toHaveLength(1);
		expect(tracked.mount.mock.calls.length - tracked.unmount.mock.calls.length).toBe(1);
		expect(console.error).not.toHaveBeenCalled();
	});

	it.each<[string, unknown]>([
		['no default export', {}],
		['a default export without mount', { default: () => null }],
	])('shows an explicit error for a module with %s', async (_, module) => {
		load.mockResolvedValue(module);

		render(view());

		expect(await screen.findByText(/^Custom: .*(mount|default|App)/i)).toBeTruthy();
	});

	it('mounts after a retry that follows a load failure', async () => {
		load.mockRejectedValueOnce(new Error('down')).mockResolvedValue({ default: trackedApp().app });
		render(view());
		await screen.findByText('Custom: down');

		fireEvent.click(screen.getByRole('button', { name: 'Again' }));
		await flush();

		expect(screen.getByText('Hello Antsa')).toBeTruthy();
		expect(screen.queryByText('Custom: down')).toBeNull();
		expect(load).toHaveBeenCalledTimes(2);
	});

	it('mounts after a retry that follows a mount failure', async () => {
		const failing: RemoteApp<Props> = { mount: () => Promise.reject(new Error('mount crash')) };
		load.mockResolvedValueOnce({ default: failing }).mockResolvedValue({ default: trackedApp().app });
		render(view());
		await screen.findByText('Custom: mount crash');

		fireEvent.click(screen.getByRole('button', { name: 'Again' }));
		await flush();

		expect(screen.getByText('Hello Antsa')).toBeTruthy();
	});

	it('shows the error UI for an uncaught render error of the remote', async () => {
		vi.mocked(console.error).mockImplementation(() => undefined);
		const Crashing = (): never => {
			throw new Error('render crash');
		};
		load.mockResolvedValue({ default: defineReactApp<Props>(Crashing) });

		render(view());

		expect(await screen.findByText('Custom: render crash')).toBeTruthy();
	});

	it('shows a default alert with a working retry when no error component is given', async () => {
		load.mockRejectedValueOnce(new Error('down')).mockResolvedValue({ default: trackedApp().app });
		render(<RemoteAppView remotes={remotes} remote='team' module='App' navigator={navigator} basePath='/team' props={{ name: 'Antsa' }} />);
		await screen.findByRole('alert');

		fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
		await flush();

		expect(screen.getByText('Hello Antsa')).toBeTruthy();
		expect(screen.queryByRole('alert')).toBeNull();
	});
});
