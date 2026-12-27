import { untrack } from 'svelte';
import { isNotFound } from '@demo/platform';

export type Resource<T> =
	| { status: 'loading' }
	| { status: 'ready'; data: T }
	| { status: 'notFound' }
	| { status: 'failed' };

export type ResourceHandle<T> = {
	readonly current: Resource<T>;
	retry(): void;
};

const toFailure = <T>(error: unknown): Resource<T> =>
	isNotFound(error) ? { status: 'notFound' } : { status: 'failed' };

export const createResource = <Key, T>(
	key: () => Key,
	load: (key: Key, signal: AbortSignal) => Promise<T>,
): ResourceHandle<T> => {
	let resource = $state.raw<Resource<T>>({ status: 'loading' });
	let controller: AbortController | undefined;
	const currentKey = $derived(key());

	const run = (requestKey: Key): void => {
		controller?.abort();
		const request = new AbortController();
		controller = request;
		resource = { status: 'loading' };
		untrack(() => load(requestKey, request.signal)).then(
			(data) => {
				if (!request.signal.aborted) {
					resource = { status: 'ready', data };
				}
			},
			(error: unknown) => {
				if (!request.signal.aborted) {
					resource = toFailure<T>(error);
				}
			},
		);
	};

	$effect(() => {
		run(currentKey);
		return () => controller?.abort();
	});

	return {
		get current() {
			return resource;
		},
		retry: () => run(untrack(() => currentKey)),
	};
};
