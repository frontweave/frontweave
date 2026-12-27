import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { lazyRemote } from '../src/react/index.js';
import type { RemoteErrorProps } from '../src/react/index.js';
import type { Remotes } from '../src/runtime/index.js';

const load = vi.fn<(remote: string, module: string) => Promise<unknown>>();
const remotes: Remotes = {
	load: <Module,>(remote: string, module: string) => load(remote, module) as Promise<Module>,
};

const Greeting = ({ name = 'world' }: { name?: string }) => <p>Hello {name}</p>;

const Crashing = (): never => {
	throw new Error('render crash');
};

const CustomError = ({ error, retry }: RemoteErrorProps) => (
	<div>
		<p>Custom: {error instanceof Error ? error.message : String(error)}</p>
		<button type='button' onClick={retry}>
			Again
		</button>
	</div>
);

beforeEach(() => {
	load.mockReset();
	vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
	cleanup();
	vi.restoreAllMocks();
});

describe('lazyRemote loading', () => {
	it('loads nothing before the first render', () => {
		lazyRemote(remotes, 'catalog', 'ProductList');

		expect(load).not.toHaveBeenCalled();
	});

	it('renders the default export of the requested module with its props', async () => {
		load.mockResolvedValue({ default: Greeting });
		const Remote = lazyRemote<{ name: string }>(remotes, 'catalog', 'ProductList');

		render(<Remote name='Antsa' />);

		expect(await screen.findByText('Hello Antsa')).toBeTruthy();
		expect(load).toHaveBeenCalledWith('catalog', 'ProductList');
	});

	it('renders the named export given by exportName', async () => {
		load.mockResolvedValue({ default: Crashing, Greeting });
		const Remote = lazyRemote(remotes, 'catalog', 'ProductList', { exportName: 'Greeting' });

		render(<Remote />);

		expect(await screen.findByText('Hello world')).toBeTruthy();
	});

	it('shows the loading node in its own Suspense while the rest of the page stays visible', async () => {
		let resolve: (module: unknown) => void = () => undefined;
		load.mockReturnValue(
			new Promise((onResolve) => {
				resolve = onResolve;
			}),
		);
		const Remote = lazyRemote(remotes, 'catalog', 'ProductList', { loading: <p>Loading remote</p> });

		render(
			<>
				<p>Page</p>
				<Remote />
			</>,
		);

		expect(screen.getByText('Loading remote')).toBeTruthy();
		expect(screen.getByText('Page')).toBeTruthy();
		await act(async () => resolve({ default: Greeting }));
		expect(await screen.findByText('Hello world')).toBeTruthy();
		expect(screen.queryByText('Loading remote')).toBeNull();
	});

	it('shows nothing by default while loading', () => {
		load.mockReturnValue(new Promise(() => undefined));
		const Remote = lazyRemote(remotes, 'catalog', 'ProductList');

		const { container } = render(<Remote />);

		expect(container.textContent).toBe('');
	});

	it('keeps the loaded component across unmount and remount', async () => {
		load.mockResolvedValue({ default: Greeting });
		const Remote = lazyRemote(remotes, 'catalog', 'ProductList');
		const first = render(<Remote />);
		await screen.findByText('Hello world');
		first.unmount();

		render(<Remote />);

		expect(await screen.findByText('Hello world')).toBeTruthy();
		expect(load).toHaveBeenCalledTimes(1);
	});

	it('keeps the state of the remote component when the parent renders again', async () => {
		const Counter = () => {
			const [count, setCount] = useState(0);
			return (
				<button type='button' onClick={() => setCount(count + 1)}>
					Count {count}
				</button>
			);
		};
		load.mockResolvedValue({ default: Counter });
		const Remote = lazyRemote(remotes, 'catalog', 'ProductList');
		const view = render(<Remote />);
		fireEvent.click(await screen.findByRole('button', { name: 'Count 0' }));

		view.rerender(<Remote />);

		expect(screen.getByRole('button', { name: 'Count 1' })).toBeTruthy();
	});
});

describe('lazyRemote errors', () => {
	it('shows the default alert on a load failure without breaking the page', async () => {
		load.mockRejectedValue(new Error('down'));
		const Remote = lazyRemote(remotes, 'cart', 'CartSummary');

		render(
			<>
				<p>Page</p>
				<Remote />
			</>,
		);

		const alert = await screen.findByRole('alert');
		expect(alert.textContent).toContain('Module indisponible');
		expect(screen.getByRole('button', { name: 'Réessayer' }).getAttribute('type')).toBe('button');
		expect(screen.getByText('Page')).toBeTruthy();
	});

	it('shows the default alert on a render crash without breaking the page', async () => {
		load.mockResolvedValue({ default: Crashing });
		const Remote = lazyRemote(remotes, 'cart', 'CartSummary');

		render(
			<>
				<p>Page</p>
				<Remote />
			</>,
		);

		expect((await screen.findByRole('alert')).textContent).toContain('Module indisponible');
		expect(screen.getByText('Page')).toBeTruthy();
	});

	it('passes the failure to a custom error component', async () => {
		load.mockRejectedValue(new Error('remote is down'));
		const Remote = lazyRemote(remotes, 'cart', 'CartSummary', { error: CustomError });

		render(<Remote />);

		expect(await screen.findByText('Custom: remote is down')).toBeTruthy();
		expect(screen.queryByRole('alert')).toBeNull();
	});

	it('loads again on retry and renders the component once it succeeds', async () => {
		load
			.mockRejectedValueOnce(new Error('down'))
			.mockRejectedValueOnce(new Error('still down'))
			.mockResolvedValue({ default: Greeting });
		const Remote = lazyRemote(remotes, 'cart', 'CartSummary', { error: CustomError });
		render(<Remote />);
		await screen.findByText('Custom: down');

		fireEvent.click(screen.getByRole('button', { name: 'Again' }));
		await screen.findByText('Custom: still down');
		fireEvent.click(screen.getByRole('button', { name: 'Again' }));

		expect(await screen.findByText('Hello world')).toBeTruthy();
		expect(load).toHaveBeenCalledTimes(3);
	});

	it('loads again on retry after a render crash', async () => {
		load.mockResolvedValueOnce({ default: Crashing }).mockResolvedValue({ default: Greeting });
		const Remote = lazyRemote(remotes, 'cart', 'CartSummary');
		render(<Remote />);

		fireEvent.click(await screen.findByRole('button', { name: 'Réessayer' }));

		expect(await screen.findByText('Hello world')).toBeTruthy();
		expect(screen.queryByRole('alert')).toBeNull();
		expect(load).toHaveBeenCalledTimes(2);
	});

	it('reports a missing export with an explicit message', async () => {
		load.mockResolvedValue({ default: Greeting });
		const Remote = lazyRemote(remotes, 'catalog', 'ProductList', { exportName: 'Absent', error: CustomError });

		render(<Remote />);

		expect(await screen.findByText(/^Custom: .*Absent/)).toBeTruthy();
	});
});
