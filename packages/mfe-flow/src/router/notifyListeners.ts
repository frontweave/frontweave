import type { NavigationUpdate } from './types.js';

export const notifyListeners = (listeners: Set<(update: NavigationUpdate) => void>, update: NavigationUpdate): void => {
	for (const listener of [...listeners]) {
		if (listeners.has(listener)) {
			listener(update);
		}
	}
};
