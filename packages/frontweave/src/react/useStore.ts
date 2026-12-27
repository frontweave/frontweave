import { useCallback, useSyncExternalStore } from 'react';
import type { ReadableStore } from '../store/index.js';

export const useStore = <T>(store: ReadableStore<T>): T => {
	const subscribe = useCallback((listener: () => void) => store.subscribe(listener), [store]);
	const getSnapshot = useCallback(() => store.get(), [store]);
	return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
};
