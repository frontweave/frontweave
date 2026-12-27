import { afterEach, describe, expect, it, vi } from 'vitest';
import { createStore } from '../src/store/index.js';

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('createStore', () => {
	it('returns the initial value, then the last value set', () => {
		const store = createStore('first');
		expect(store.get()).toBe('first');

		store.set('second');

		expect(store.get()).toBe('second');
	});

	it('notifies subscribers once per change, with the new value already readable', () => {
		const store = createStore(1);
		const seen: number[] = [];
		store.subscribe(() => seen.push(store.get()));

		store.set(2);
		store.set(3);

		expect(seen).toEqual([2, 3]);
	});

	it.each<[string, unknown]>([
		['the same primitive', 'value'],
		['the same object', { id: 1 }],
		['NaN over NaN', Number.NaN],
	])('does not notify when set with %s', (_, value) => {
		const store = createStore(value);
		const listener = vi.fn();
		store.subscribe(listener);

		store.set(value);

		expect(listener).not.toHaveBeenCalled();
	});

	it.each<[string, unknown, unknown]>([
		['an equal but distinct object', { id: 1 }, { id: 1 }],
		['-0 over 0', 0, -0],
	])('notifies when set with %s', (_, initial, next) => {
		const store = createStore(initial);
		const listener = vi.fn();
		store.subscribe(listener);

		store.set(next);

		expect(listener).toHaveBeenCalledTimes(1);
		expect(Object.is(store.get(), next)).toBe(true);
	});

	it('stops notifying an unsubscribed listener', () => {
		const store = createStore(1);
		const listener = vi.fn();
		const unsubscribe = store.subscribe(listener);

		unsubscribe();
		store.set(2);

		expect(listener).not.toHaveBeenCalled();
	});

	it('does not call a listener removed during the notification', () => {
		const store = createStore(1);
		const removed = vi.fn();
		let remove: () => void = () => undefined;
		store.subscribe(() => remove());
		remove = store.subscribe(removed);

		store.set(2);

		expect(removed).not.toHaveBeenCalled();
	});

	it('runs the other listeners when one throws, and rethrows its error in a microtask', () => {
		const microtasks: (() => void)[] = [];
		vi.stubGlobal('queueMicrotask', (task: () => void) => {
			microtasks.push(task);
		});
		const failure = new Error('listener crash');
		const store = createStore(1);
		const before = vi.fn();
		const after = vi.fn();
		store.subscribe(before);
		store.subscribe(() => {
			throw failure;
		});
		store.subscribe(after);

		expect(() => store.set(2)).not.toThrow();

		expect(before).toHaveBeenCalledTimes(1);
		expect(after).toHaveBeenCalledTimes(1);
		expect(microtasks).toHaveLength(1);
		expect(() => microtasks[0]?.()).toThrow(failure);
	});

	it('counts the same function subscribed twice as two subscriptions', () => {
		const store = createStore(1);
		const listener = vi.fn();
		const unsubscribeFirst = store.subscribe(listener);
		const unsubscribeSecond = store.subscribe(listener);

		store.set(2);
		expect(listener).toHaveBeenCalledTimes(2);

		unsubscribeFirst();
		unsubscribeFirst();
		store.set(3);
		expect(listener).toHaveBeenCalledTimes(3);

		unsubscribeSecond();
		store.set(4);
		expect(listener).toHaveBeenCalledTimes(3);
	});
});
