import { DestroyRef, inject, signal, type Signal } from '@angular/core';
import type { ReadableStore } from '../store/index.js';

export const injectStore = <T>(store: ReadableStore<T>): Signal<T> => {
	const destroyRef = inject(DestroyRef);
	const value = signal(store.get());
	const synchronize = (): void => {
		value.set(store.get());
	};
	destroyRef.onDestroy(store.subscribe(synchronize));
	synchronize();
	return value.asReadonly();
};
