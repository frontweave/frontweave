import { createSubscriber } from 'svelte/reactivity';
import type { Navigator } from '../router/index.js';

export const createCurrentPath = (navigator: Navigator): { readonly current: string } => {
	const subscribe = createSubscriber((update) => navigator.subscribe(update));
	return {
		get current(): string {
			subscribe();
			return navigator.path;
		},
	};
};
