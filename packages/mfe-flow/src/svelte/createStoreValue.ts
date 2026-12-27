import { createSubscriber } from 'svelte/reactivity';
import type { ReadableStore } from '../store/index.js';

export const createStoreValue = <T>(store: ReadableStore<T>): { readonly current: T } => {
	const subscribe = createSubscriber((update) => store.subscribe(update));
	return {
		get current(): T {
			subscribe();
			return store.get();
		},
	};
};
