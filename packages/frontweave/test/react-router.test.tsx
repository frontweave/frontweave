import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode, useLayoutEffect } from 'react';
import type { ReactNode } from 'react';
import { Link, Route, Routes, useLocation, useNavigate, useNavigationType, useParams } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { NavigatorRouter } from '../src/react-router/index.js';
import { createBrowserNavigator } from '../src/router/index.js';
import type { BrowserNavigator, Navigator } from '../src/router/index.js';
import { currentUrl, nextPopState, resetUrl } from './support/browser.js';

let navigator: BrowserNavigator;

const Probe = () => {
	const location = useLocation();
	const type = useNavigationType();
	const navigate = useNavigate();
	return (
		<>
			<output data-testid='location'>{`${location.pathname}${location.search}${location.hash}`}</output>
			<output data-testid='type'>{type}</output>
			<output data-testid='key'>{location.key}</output>
			<output data-testid='state'>{JSON.stringify(location.state)}</output>
			<Link to='/items/2?tab=a'>to two</Link>
			<button type='button' onClick={() => navigate({ pathname: '/items/3', search: '?q=1', hash: '#h' }, { state: { from: 'object' } })}>
				object
			</button>
			<button type='button' onClick={() => navigate('/items/4', { replace: true })}>
				replace
			</button>
			<button type='button' onClick={() => navigate(-1)}>
				back
			</button>
		</>
	);
};

const Item = () => <h2>Item {useParams().id}</h2>;

const app = (target: Navigator, extra?: ReactNode) => (
	<NavigatorRouter navigator={target}>
		<Probe />
		<Routes>
			<Route path='/' element={<h2>Home</h2>} />
			<Route path='/items/:id' element={<Item />} />
		</Routes>
		{extra}
	</NavigatorRouter>
);

const text = (id: string) => screen.getByTestId(id).textContent;

const click = (name: string) => fireEvent.click(screen.getByText(name));

beforeEach(() => {
	resetUrl();
	navigator = createBrowserNavigator();
});

afterEach(() => {
	cleanup();
	navigator.destroy();
});

describe('NavigatorRouter', () => {
	it('renders the route matching the navigator path', () => {
		navigator.replace('/items/1?tab=x#y');

		render(app(navigator));

		expect(screen.getByRole('heading', { name: 'Item 1' })).toBeTruthy();
		expect(text('location')).toBe('/items/1?tab=x#y');
	});

	it('follows navigations made on the navigator', () => {
		render(app(navigator));

		act(() => navigator.push('/items/5', { id: 5 }));

		expect(screen.getByRole('heading', { name: 'Item 5' })).toBeTruthy();
		expect(text('type')).toBe('PUSH');
		expect(text('state')).toBe('{"id":5}');
	});

	it('pushes through the navigator when a Link is clicked', () => {
		render(app(navigator));
		const length = history.length;

		click('to two');

		expect(currentUrl()).toBe('/items/2?tab=a');
		expect(history.length).toBe(length + 1);
		expect(screen.getByRole('heading', { name: 'Item 2' })).toBeTruthy();
	});

	it('accepts a partial path object on navigate', () => {
		render(app(navigator));

		click('object');

		expect(currentUrl()).toBe('/items/3?q=1#h');
		expect(text('state')).toBe('{"from":"object"}');
	});

	it('replaces the entry on navigate with replace', () => {
		render(app(navigator));
		const length = history.length;

		click('replace');

		expect(currentUrl()).toBe('/items/4');
		expect(history.length).toBe(length);
		expect(text('type')).toBe('REPLACE');
	});

	it('goes back through the navigator and reports a POP', async () => {
		render(app(navigator));
		click('to two');

		await act(async () => {
			const popped = nextPopState();
			click('back');
			await popped;
		});

		expect(screen.getByRole('heading', { name: 'Home' })).toBeTruthy();
		expect(text('type')).toBe('POP');
	});

	it('changes location.key on each navigation', () => {
		render(app(navigator));
		const keys = [text('key')];

		act(() => navigator.push('/items/1'));
		keys.push(text('key'));
		act(() => navigator.push('/items/1'));
		keys.push(text('key'));

		expect(new Set(keys).size).toBe(3);
	});

	it('does not miss a navigation made between the first render and the subscription', () => {
		const Redirect = () => {
			useLayoutEffect(() => {
				navigator.replace('/items/9');
			}, []);
			return null;
		};

		render(app(navigator, <Redirect />));

		expect(screen.getByRole('heading', { name: 'Item 9' })).toBeTruthy();
	});

	it('works inside a scoped navigator with full hrefs', () => {
		navigator.replace('/team/items/1');

		render(<StrictMode>{app(navigator.scope('/team'))}</StrictMode>);

		expect(screen.getByRole('heading', { name: 'Item 1' })).toBeTruthy();
		const href = screen.getByText('to two').getAttribute('href') ?? '';
		expect(new URL(href, location.href).pathname).toBe('/team/items/2');
		click('to two');
		expect(currentUrl()).toBe('/team/items/2?tab=a');
	});
});
