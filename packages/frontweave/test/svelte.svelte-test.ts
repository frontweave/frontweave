import { flushSync } from 'svelte';
import * as internal from 'svelte/internal/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBrowserNavigator } from '../src/router/index.js';
import type { BrowserNavigator, Navigator } from '../src/router/index.js';
import { createCurrentPath, defineSvelteApp } from '../src/svelte/index.js';
import { resetUrl } from './support/browser.js';

const { effect_root: effectRoot, render_effect: renderEffect } = internal as unknown as {
	effect_root(effect: () => void): () => void;
	render_effect(effect: () => void | (() => void)): void;
};

type Props = { name: string };

let navigator: BrowserNavigator;
let element: HTMLDivElement;

beforeEach(() => {
	resetUrl('/stock/2');
	navigator = createBrowserNavigator();
	element = document.body.appendChild(document.createElement('div'));
});

afterEach(() => {
	navigator.destroy();
	document.body.replaceChildren();
});

const handWritten = () => {
	const created = vi.fn<(props: Props & { navigator: Navigator }) => void>();
	const component = (anchor: ChildNode, props: Props & { navigator: Navigator }) => {
		created(props);
		const paragraph = document.createElement('p');
		anchor.before(paragraph);
		renderEffect(() => {
			paragraph.textContent = `Hello ${props.name}`;
		});
		renderEffect(() => () => paragraph.remove());
	};
	const app = defineSvelteApp<Props>(component as unknown as Parameters<typeof defineSvelteApp<Props>>[0]);
	return { app, created };
};

const mountWith = async (app: ReturnType<typeof handWritten>['app']) => {
	const mounted = await app.mount({ element, navigator, props: { name: 'Antsa' }, onError: vi.fn() });
	flushSync();
	return mounted;
};

describe('defineSvelteApp', () => {
	it('gives the component the navigator and the props', async () => {
		const { app, created } = handWritten();

		await mountWith(app);

		const props = created.mock.calls[0]?.[0];
		expect(element.textContent).toBe('Hello Antsa');
		expect(props?.navigator).toBe(navigator);
		expect(props && 'name' in props).toBe(true);
		expect(Object.keys(props ?? {})).toEqual(expect.arrayContaining(['name', 'navigator']));
	});

	it('applies new props reactively without recreating the component', async () => {
		const { app, created } = handWritten();
		const mounted = await mountWith(app);

		mounted.update({ name: 'Noor' });
		flushSync();

		expect(element.textContent).toBe('Hello Noor');
		expect(created).toHaveBeenCalledTimes(1);
	});

	it('destroys the component on unmount', async () => {
		const mounted = await mountWith(handWritten().app);

		await mounted.unmount();
		flushSync();

		expect(element.textContent).toBe('');
	});
});

describe('createCurrentPath', () => {
	it('returns the current path of the navigator', () => {
		const current = createCurrentPath(navigator.scope('/stock'));
		expect(current.current).toBe('/2');

		navigator.push('/stock/3');

		expect(current.current).toBe('/3');
	});

	it('re-runs effects that read it when the path changes', () => {
		const current = createCurrentPath(navigator.scope('/stock'));
		const seen: string[] = [];
		const destroy = effectRoot(() => {
			renderEffect(() => {
				seen.push(current.current);
			});
		});
		flushSync();

		navigator.push('/stock/3');
		flushSync();
		destroy();

		expect(seen).toEqual(['/2', '/3']);
	});
});
