import { isNotFound } from '@demo/platform';
import { onScopeDispose, shallowRef, watch, type ShallowRef } from 'vue';

export type LoadState<T> =
	| { status: 'loading' }
	| { status: 'ready'; data: T }
	| { status: 'notFound' }
	| { status: 'failed' };

export type Loader<T> = {
	state: Readonly<ShallowRef<LoadState<T>>>;
	retry(): void;
};

const failureState = <T>(error: unknown): LoadState<T> =>
	isNotFound(error) ? { status: 'notFound' } : { status: 'failed' };

export const useLoader = <K, T>(
	source: () => K | undefined,
	load: (key: K, signal: AbortSignal) => Promise<T>,
): Loader<T> => {
	const state = shallowRef<LoadState<T>>({ status: 'loading' });
	let pending: AbortController | undefined;

	const run = (key: K | undefined): void => {
		pending?.abort();
		pending = undefined;
		if (key === undefined) {
			state.value = { status: 'notFound' };
			return;
		}
		const request = new AbortController();
		pending = request;
		state.value = { status: 'loading' };
		void load(key, request.signal).then(
			(data) => {
				if (!request.signal.aborted) {
					state.value = { status: 'ready', data };
				}
			},
			(error: unknown) => {
				if (!request.signal.aborted) {
					state.value = failureState<T>(error);
				}
			},
		);
	};

	watch(source, (key) => run(key), { immediate: true });
	onScopeDispose(() => pending?.abort());

	return { state, retry: () => run(source()) };
};
