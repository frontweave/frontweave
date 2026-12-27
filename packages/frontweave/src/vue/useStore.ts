import { onScopeDispose, shallowRef, type ShallowRef } from 'vue';
import type { ReadableStore } from '../store/index.js';

export const useStore = <T>(store: ReadableStore<T>): Readonly<ShallowRef<T>> => {
	const value = shallowRef(store.get()) as ShallowRef<T>;
	const synchronize = (): void => {
		value.value = store.get();
	};
	onScopeDispose(store.subscribe(synchronize));
	synchronize();
	return value;
};
