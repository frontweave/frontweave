import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRevocableNavigator } from '../src/router/createRevocableNavigator.js';
import { createBrowserNavigator, createExternalNavigator } from '../src/router/index.js';
import type { BrowserNavigator, Navigator } from '../src/router/index.js';
import { recorded, trackedBlocker, unloadPrevented } from './support/blockers.js';
import { currentUrl, nextPopState, resetUrl, settle } from './support/browser.js';

let navigator: BrowserNavigator;

const pushed = (...paths: string[]) => {
	for (const path of paths) {
		navigator.push(path, `state of ${path}`);
	}
};

const reaches = (url: string) => vi.waitFor(() => expect(currentUrl()).toBe(url));

const asks = (tracked: ReturnType<typeof trackedBlocker>, times = 1) =>
	vi.waitFor(() => expect(tracked.asked).toHaveLength(times));

const quiet = async () => {
	for (let turn = 0; turn < 10; turn += 1) {
		await settle();
	}
};

beforeEach(() => {
	resetUrl();
	navigator = createBrowserNavigator();
});

afterEach(async () => {
	navigator.destroy();
	await quiet();
	vi.restoreAllMocks();
});

type Attempt = [string, (target: Navigator) => void, string, string];

const attempts: Attempt[] = [
	['push', (target) => target.push('/b', 'next'), '/b', 'push'],
	['replace', (target) => target.replace('/b', 'next'), '/b', 'replace'],
];

describe('blocking push and replace', () => {
	it.each(attempts)('leaves URL, path, state and listeners untouched on a dirty %s', (_, attempt) => {
		pushed('/a');
		const length = history.length;
		const updates = recorded(navigator);
		const tracked = trackedBlocker();
		navigator.block(tracked.blocker);

		attempt(navigator);

		expect(currentUrl()).toBe('/a');
		expect(history.length).toBe(length);
		expect(navigator.path).toBe('/a');
		expect(navigator.state).toBe('state of /a');
		expect(updates).toEqual([]);
		expect(tracked.asked).toHaveLength(1);
	});

	it.each(attempts)('performs the original %s on proceed', (_, attempt, path, action) => {
		pushed('/a');
		const updates = recorded(navigator);
		const tracked = trackedBlocker();
		navigator.block(tracked.blocker);
		attempt(navigator);

		tracked.asked[0]?.proceed();

		expect(currentUrl()).toBe(path);
		expect(navigator.state).toBe('next');
		expect(updates).toEqual([expect.objectContaining({ path, state: 'next', action })]);
	});

	it.each(attempts)('does nothing on cancel of a %s', (_, attempt) => {
		const updates = recorded(navigator);
		const tracked = trackedBlocker();
		navigator.block(tracked.blocker);
		attempt(navigator);

		tracked.asked[0]?.cancel();

		expect(currentUrl()).toBe('/');
		expect(updates).toEqual([]);
	});

	it.each([
		['the query', '/a?page=2'],
		['the hash', '/a#section'],
		['the query and the hash', '/a?page=2#section'],
	])('lets a change of only %s pass while dirty', (_, path) => {
		pushed('/a');
		const tracked = trackedBlocker();
		navigator.block(tracked.blocker);

		navigator.push(path);

		expect(currentUrl()).toBe(path);
		expect(tracked.asked).toEqual([]);
	});

	it.each<[string, (target: Navigator) => void]>([
		['push', (target) => target.push('/b', undefined, { force: true })],
		['replace', (target) => target.replace('/b', undefined, { force: true })],
	])('skips the check on a forced %s', (_, attempt) => {
		const tracked = trackedBlocker();
		navigator.block(tracked.blocker);

		attempt(navigator);

		expect(currentUrl()).toBe('/b');
		expect(tracked.asked).toEqual([]);
	});

	it('asks according to isDirty at the time of the navigation', () => {
		const tracked = trackedBlocker(false);
		navigator.block(tracked.blocker);

		navigator.push('/a');
		tracked.state.dirty = true;
		navigator.push('/b');

		expect(currentUrl()).toBe('/a');
		expect(tracked.asked).toHaveLength(1);
	});

	it('asks two dirty blockers in turn and performs the navigation once after both', () => {
		const first = trackedBlocker();
		const second = trackedBlocker();
		const updates = recorded(navigator);
		navigator.block(first.blocker);
		navigator.block(second.blocker);

		navigator.push('/a');
		expect([first.asked.length, second.asked.length]).toEqual([1, 0]);
		first.asked[0]?.proceed();
		expect([first.asked.length, second.asked.length]).toEqual([1, 1]);
		expect(currentUrl()).toBe('/');
		second.asked[0]?.proceed();

		expect(currentUrl()).toBe('/a');
		expect(updates).toHaveLength(1);
	});

	it('does nothing when the second blocker cancels', () => {
		const first = trackedBlocker();
		const second = trackedBlocker();
		navigator.block(first.blocker);
		navigator.block(second.blocker);
		navigator.push('/a');

		first.asked[0]?.proceed();
		second.asked[0]?.cancel();

		expect(currentUrl()).toBe('/');
	});

	it('asks only the dirty blocker when another is clean', () => {
		const clean = trackedBlocker(false);
		const dirty = trackedBlocker();
		navigator.block(clean.blocker);
		navigator.block(dirty.blocker);

		navigator.push('/a');
		dirty.asked[0]?.proceed();

		expect(clean.asked).toEqual([]);
		expect(currentUrl()).toBe('/a');
	});

	it('stops asking a blocker once removed, and removing it twice keeps the others', () => {
		const removed = trackedBlocker();
		const kept = trackedBlocker();
		const remove = navigator.block(removed.blocker);
		navigator.block(kept.blocker);

		remove();
		remove();
		navigator.push('/a');

		expect(removed.asked).toEqual([]);
		expect(kept.asked).toHaveLength(1);
		expect(currentUrl()).toBe('/');
	});
});

describe('blocking back, forward and go', () => {
	it('returns to the current entry without notifying, then asks', async () => {
		pushed('/a', '/b', '/c');
		const updates = recorded(navigator);
		const seen: [string, unknown][] = [];
		const observe = () => seen.push([navigator.path, navigator.state]);
		window.addEventListener('popstate', observe);
		const urlsWhenAsked: string[] = [];
		const tracked = trackedBlocker();
		navigator.block({
			isDirty: tracked.blocker.isDirty,
			onBlocked: (navigation) => {
				urlsWhenAsked.push(currentUrl());
				tracked.blocker.onBlocked(navigation);
			},
		});

		history.back();
		await asks(tracked);
		window.removeEventListener('popstate', observe);

		expect(urlsWhenAsked).toEqual(['/c']);
		expect(seen.every(([path, state]) => path === '/c' && state === 'state of /c')).toBe(true);
		expect(navigator.path).toBe('/c');
		expect(navigator.state).toBe('state of /c');
		expect(updates).toEqual([]);
	});

	it('goes to the asked entry on proceed after a back and notifies one pop', async () => {
		pushed('/a', '/b');
		const updates = recorded(navigator);
		const tracked = trackedBlocker();
		navigator.block(tracked.blocker);
		history.back();
		await asks(tracked);

		tracked.asked[0]?.proceed();
		await reaches('/a');
		await quiet();

		expect(navigator.path).toBe('/a');
		expect(updates).toEqual([{ path: '/a', state: 'state of /a', action: 'pop', delta: -1 }]);
		expect(tracked.asked).toHaveLength(1);
	});

	it('asks again on a new back after a cancel', async () => {
		pushed('/a', '/b');
		const tracked = trackedBlocker();
		navigator.block(tracked.blocker);
		history.back();
		await asks(tracked);
		tracked.asked[0]?.cancel();

		history.back();
		await asks(tracked, 2);
		await quiet();

		expect(currentUrl()).toBe('/b');
		expect(navigator.path).toBe('/b');
	});

	it('blocks a forward navigation and performs it on proceed', async () => {
		pushed('/a', '/b');
		const popped = nextPopState();
		history.back();
		await popped;
		const tracked = trackedBlocker();
		navigator.block(tracked.blocker);

		history.forward();
		await asks(tracked);
		expect(currentUrl()).toBe('/a');
		tracked.asked[0]?.proceed();

		await reaches('/b');
	});

	it('blocks go(-2) and performs the same delta on proceed', async () => {
		pushed('/a', '/b', '/c');
		const tracked = trackedBlocker();
		navigator.block(tracked.blocker);

		navigator.go(-2);
		await asks(tracked);
		expect(currentUrl()).toBe('/c');
		tracked.asked[0]?.proceed();

		await reaches('/a');
	});

	it('stays on the current page after two quick backs', async () => {
		pushed('/a', '/b', '/c');
		const updates = recorded(navigator);
		const tracked = trackedBlocker();
		navigator.block(tracked.blocker);

		history.back();
		history.back();
		await asks(tracked);
		await quiet();

		expect(currentUrl()).toBe('/c');
		expect(navigator.path).toBe('/c');
		expect(updates).toEqual([]);
		expect(tracked.asked).toHaveLength(1);
		tracked.asked[0]?.proceed();
		await reaches('/b');
	});

	it('asks two dirty blockers in turn on back', async () => {
		pushed('/a', '/b');
		const first = trackedBlocker();
		const second = trackedBlocker();
		navigator.block(first.blocker);
		navigator.block(second.blocker);

		history.back();
		await asks(first);
		first.asked[0]?.proceed();
		await asks(second);
		expect(currentUrl()).toBe('/b');
		second.asked[0]?.proceed();

		await reaches('/a');
	});

	it('lets a back that only changes the query pass', async () => {
		pushed('/a', '/a?page=2');
		const tracked = trackedBlocker();
		navigator.block(tracked.blocker);

		history.back();
		await reaches('/a');
		await quiet();

		expect(navigator.path).toBe('/a');
		expect(tracked.asked).toEqual([]);
	});

	it('skips the check on a forced go and checks the next back again', async () => {
		pushed('/a', '/b', '/c');
		const tracked = trackedBlocker();
		navigator.block(tracked.blocker);

		navigator.go(-1, { force: true });
		await reaches('/b');
		await quiet();
		expect(tracked.asked).toEqual([]);
		history.back();
		await asks(tracked);

		expect(currentUrl()).toBe('/b');
	});
});

describe('beforeunload', () => {
	it('is prevented only while a registered blocker is dirty', () => {
		const tracked = trackedBlocker(false);
		expect(unloadPrevented()).toBe(false);
		navigator.block(tracked.blocker);
		expect(unloadPrevented()).toBe(false);

		tracked.state.dirty = true;

		expect(unloadPrevented()).toBe(true);
	});

	it('is no longer listened to once the last blocker is removed', () => {
		const isDirty = vi.fn(() => true);
		const remove = navigator.block({ isDirty, onBlocked: () => undefined });
		remove();

		expect(unloadPrevented()).toBe(false);
		expect(isDirty).not.toHaveBeenCalled();
	});

	it('is no longer prevented after destroy', () => {
		navigator.block(trackedBlocker().blocker);

		navigator.destroy();

		expect(unloadPrevented()).toBe(false);
	});
});

describe('root and scoped blocking', () => {
	it('is its own root and the root of its scopes', () => {
		expect(navigator.root).toBe(navigator);
		expect(navigator.scope('/a').root).toBe(navigator);
		expect(navigator.scope('/a').scope('/b').root).toBe(navigator);
	});

	it('registers a scoped blocker for the whole page', () => {
		navigator.push('/orders/1');
		const tracked = trackedBlocker();
		navigator.scope('/orders').block(tracked.blocker);

		navigator.push('/stock');

		expect(currentUrl()).toBe('/orders/1');
		expect(tracked.asked).toHaveLength(1);
	});

	it('forwards force from a scoped navigator', async () => {
		const scoped = navigator.scope('/orders');
		const tracked = trackedBlocker();
		scoped.block(tracked.blocker);

		scoped.push('/1', undefined, { force: true });
		scoped.replace('/2', undefined, { force: true });
		scoped.push('/3', undefined, { force: true });
		scoped.go(-1, { force: true });
		await reaches('/orders/2');

		expect(tracked.asked).toEqual([]);
	});
});

describe('revoked navigator', () => {
	it('keeps one guarded root and forwards force', () => {
		const revocable = createRevocableNavigator(navigator.scope('/orders'));
		const { root } = revocable.navigator;
		const tracked = trackedBlocker();
		revocable.navigator.block(tracked.blocker);

		expect(revocable.navigator.root).toBe(root);
		expect(root.root).toBe(root);
		revocable.navigator.push('/1', undefined, { force: true });

		expect(currentUrl()).toBe('/orders/1');
		expect(tracked.asked).toEqual([]);
	});

	it('removes the blockers still registered, its own and those of its root', () => {
		const revocable = createRevocableNavigator(navigator.scope('/orders'));
		const own = trackedBlocker();
		const onRoot = trackedBlocker();
		revocable.navigator.block(own.blocker);
		revocable.navigator.root.block(onRoot.blocker);

		revocable.revoke();
		navigator.push('/stock');

		expect(currentUrl()).toBe('/stock');
		expect([...own.asked, ...onRoot.asked]).toEqual([]);
		expect(unloadPrevented()).toBe(false);
	});

	it('ignores blockers and root navigations after revoke', () => {
		const revocable = createRevocableNavigator(navigator);
		const { root } = revocable.navigator;
		revocable.revoke();
		const tracked = trackedBlocker();

		const remove = revocable.navigator.block(tracked.blocker);
		root.push('/ignored');
		expect(currentUrl()).toBe('/');
		navigator.push('/a');
		remove();

		expect(currentUrl()).toBe('/a');
		expect(tracked.asked).toEqual([]);
	});
});

describe('external navigator', () => {
	it.each<[string, (target: ReturnType<typeof createExternalNavigator>) => void]>([
		['push', (target) => target.push('/b')],
		['replace', (target) => target.replace('/b')],
	])('performs %s without asking since its router already decided', (_, attempt) => {
		const tracked = trackedBlocker();
		navigator.block(tracked.blocker);

		attempt(createExternalNavigator(navigator));

		expect(currentUrl()).toBe('/b');
		expect(tracked.asked).toEqual([]);
	});

	it('forces a silent go', async () => {
		pushed('/a', '/b');
		const tracked = trackedBlocker();
		navigator.block(tracked.blocker);

		createExternalNavigator(navigator).go(-1, { silent: true });
		await reaches('/a');
		await quiet();

		expect(tracked.asked).toEqual([]);
	});

	it('does not force a go that is not silent', async () => {
		pushed('/a', '/b');
		const tracked = trackedBlocker();
		navigator.block(tracked.blocker);

		createExternalNavigator(navigator).go(-1);
		await asks(tracked);
		await quiet();

		expect(currentUrl()).toBe('/b');
	});
});
