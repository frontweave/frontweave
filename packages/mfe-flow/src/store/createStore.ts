import type { Store } from './types.js';

type Subscription = { listener: () => void };

const runListener = (listener: () => void): void => {
	try {
		listener();
	} catch (error) {
		queueMicrotask(() => {
			throw error;
		});
	}
};

export const createStore = <T>(initial: T): Store<T> => {
	const subscriptions = new Set<Subscription>();
	let value = initial;

	const notify = (): void => {
		for (const subscription of [...subscriptions]) {
			if (subscriptions.has(subscription)) {
				runListener(subscription.listener);
			}
		}
	};

	return {
		get: () => value,
		set: (next) => {
			if (Object.is(value, next)) {
				return;
			}
			value = next;
			notify();
		},
		subscribe: (listener) => {
			const subscription: Subscription = { listener };
			subscriptions.add(subscription);
			return () => {
				subscriptions.delete(subscription);
			};
		},
	};
};
