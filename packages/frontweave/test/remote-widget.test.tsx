import { act, cleanup, fireEvent, render, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { Link, Route, Routes, useLocation, useParams } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MountContext, RemoteApp } from '../src/app/index.js';
import { NavigatorRouter } from '../src/react-router/index.js';
import { defineReactApp, RemoteWidget, useLeaveGuard, useNavigator } from '../src/react/index.js';
import { createBrowserNavigator, interceptLinks } from '../src/router/index.js';
import type { BrowserNavigator, Navigator } from '../src/router/index.js';
import type { Remotes } from '../src/runtime/index.js';
import { unloadPrevented } from './support/blockers.js';
import { currentUrl, nextPopState, resetUrl, settle } from './support/browser.js';

let navigator: BrowserNavigator;
let stopLinks: () => void;
const contexts: MountContext<object>[] = [];
const unmounted = vi.fn();
const roots: Navigator[] = [];
const platform = { name: 'widget platform' };

const Item = () => <h2>item {useParams().id}</h2>;

const Location = () => <output>{useLocation().pathname}</output>;

const Widget = () => {
	const inner = useNavigator();
	const [text, setText] = useState('');
	const guard = useLeaveGuard(text !== '');
	roots.push(inner.root);
	return (
		<NavigatorRouter navigator={inner}>
			<Location />
			<Routes>
				<Route path='/' element={<h2>home</h2>} />
				<Route path='/:id' element={<Item />} />
			</Routes>
			<Link to='/2'>router link</Link>
			<a href={inner.createHref('/3')}>hash link</a>
			<a href='/billing/2'>page link</a>
			<button type='button' onClick={() => inner.root.push('/billing/1')}>
				open invoice
			</button>
			<textarea aria-label='Note' value={text} onChange={(event) => setText(event.target.value)} />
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

const reactApp = defineReactApp<object>(Widget);

const app: RemoteApp<object> = {
	mount: async (context) => {
		contexts.push(context);
		const handle = await reactApp.mount(context);
		return {
			update: (props) => handle.update(props),
			unmount: () => {
				unmounted();
				return handle.unmount();
			},
		};
	},
};

const remotes: Remotes = { load: async <Module,>() => ({ default: app }) as Module };

const widget = (initialPath?: string, key?: string) => (
	<section data-testid={key ?? 'widget'} key={key}>
		<RemoteWidget remotes={remotes} remote='team' module='App' navigator={navigator} platform={platform} initialPath={initialPath} />
	</section>
);

const idle = async () => {
	await act(async () => {
		for (let turn = 0; turn < 10; turn += 1) {
			await settle();
		}
	});
};

const renderWidget = async (initialPath?: string) => {
	const rendered = render(widget(initialPath));
	const view = within(rendered.getByTestId('widget'));
	await view.findByRole('heading');
	return { ...rendered, view };
};

type View = ReturnType<typeof within>;

const click = async (view: View, name: string) => {
	await act(async () => {
		fireEvent.click(view.getByText(name));
		await settle();
	});
};

const shows = (view: View, heading: string) =>
	waitFor(() => expect(view.getByRole('heading').textContent).toBe(heading));

const type = async (view: View, value: string) => {
	await act(async () => {
		fireEvent.change(view.getByRole('textbox'), { target: { value } });
	});
};

const preventLoad = (event: Event) => event.preventDefault();

beforeEach(() => {
	resetUrl('/home');
	navigator = createBrowserNavigator();
	stopLinks = interceptLinks(navigator, document);
	window.addEventListener('click', preventLoad);
	contexts.length = 0;
	roots.length = 0;
	unmounted.mockClear();
});

afterEach(async () => {
	cleanup();
	await idle();
	stopLinks();
	window.removeEventListener('click', preventLoad);
	navigator.destroy();
});

describe('RemoteWidget', () => {
	it.each([
		[undefined, 'home'],
		['/7', 'item 7'],
	])('starts the remote at initialPath %s with its own scope', async (initialPath, heading) => {
		const { view } = await renderWidget(initialPath);

		await shows(view, heading);
		expect(contexts[0]?.navigator.path).toBe(initialPath ?? '/');
		expect(contexts[0]?.platform).toBe(platform);
		expect(currentUrl()).toBe('/home');
	});

	it.each(['router link', 'hash link'])('navigates inside on a %s without changing the page URL', async (name) => {
		const { view } = await renderWidget();
		const length = history.length;

		await click(view, name);

		await shows(view, name === 'router link' ? 'item 2' : 'item 3');
		expect(currentUrl()).toBe('/home');
		expect(history.length).toBe(length);
	});

	it('lets a page path link reach the page', async () => {
		const { view } = await renderWidget();

		await click(view, 'page link');

		expect(currentUrl()).toBe('/billing/2');
		expect(view.getByRole('status').textContent).toBe('/');
	});

	it('gives the page navigator as root, so root.push changes the page', async () => {
		const { view } = await renderWidget();

		await click(view, 'open invoice');

		expect(currentUrl()).toBe('/billing/1');
		await shows(view, 'home');
		act(() => roots.at(-1)?.push('/from-root'));
		expect(currentUrl()).toBe('/from-root');
	});

	it('does not consume the browser Back button', async () => {
		navigator.push('/previous');
		navigator.push('/current');
		const { view } = await renderWidget();
		await click(view, 'router link');

		await act(async () => {
			const popped = nextPopState();
			history.back();
			await popped;
		});

		expect(currentUrl()).toBe('/previous');
		await shows(view, 'item 2');
	});

	it('remounts when initialPath changes and not on a re-render with the same values', async () => {
		const { view, rerender } = await renderWidget('/1');

		rerender(widget('/1'));
		await idle();
		expect(contexts).toHaveLength(1);
		rerender(widget('/5'));
		await idle();

		expect(unmounted).toHaveBeenCalledTimes(1);
		expect(contexts).toHaveLength(2);
		await shows(view, 'item 5');
	});

	it('keeps two widgets independent', async () => {
		const rendered = render(
			<>
				{widget('/', 'first')}
				{widget('/9', 'second')}
			</>,
		);
		const first = within(rendered.getByTestId('first'));
		const second = within(rendered.getByTestId('second'));
		await first.findByRole('heading');
		await second.findByRole('heading');

		await click(first, 'router link');

		await shows(first, 'item 2');
		await shows(second, 'item 9');
		expect(currentUrl()).toBe('/home');
	});

	it('blocks leaving the page while its form is dirty', async () => {
		const { view } = await renderWidget();
		await type(view, 'draft');
		expect(unloadPrevented()).toBe(true);

		act(() => navigator.push('/elsewhere'));
		expect(currentUrl()).toBe('/home');
		await view.findByRole('alertdialog');
		await click(view, 'stay');
		expect(currentUrl()).toBe('/home');
		act(() => navigator.push('/elsewhere'));
		await click(view, 'leave');

		expect(currentUrl()).toBe('/elsewhere');
	});

	it('blocks its own navigation while dirty', async () => {
		const { view } = await renderWidget();
		await type(view, 'draft');

		await click(view, 'router link');
		await view.findByRole('alertdialog');
		await shows(view, 'home');
		await click(view, 'leave');

		await shows(view, 'item 2');
		expect(currentUrl()).toBe('/home');
	});

	it('stops blocking once removed', async () => {
		const { view, unmount } = await renderWidget();
		await type(view, 'draft');

		unmount();
		await idle();
		act(() => navigator.push('/elsewhere'));

		expect(currentUrl()).toBe('/elsewhere');
		expect(unloadPrevented()).toBe(false);
	});
});
