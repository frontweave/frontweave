import type { Navigator } from './types.js';

export type RevocableNavigator = { navigator: Navigator; revoke(): void };

export const createRevocableNavigator = (source: Navigator): RevocableNavigator => {
	const removeListeners = new Set<() => void>();
	let revoked = false;

	const guard = (navigator: Navigator): Navigator => ({
		get path() {
			return navigator.path;
		},
		get state() {
			return navigator.state;
		},
		push(path, state) {
			if (!revoked) {
				navigator.push(path, state);
			}
		},
		replace(path, state) {
			if (!revoked) {
				navigator.replace(path, state);
			}
		},
		go(delta) {
			if (!revoked) {
				navigator.go(delta);
			}
		},
		createHref: (path) => navigator.createHref(path),
		subscribe(listener) {
			if (revoked) {
				return () => undefined;
			}
			const removeListener = navigator.subscribe(listener);
			removeListeners.add(removeListener);
			return () => {
				removeListeners.delete(removeListener);
				removeListener();
			};
		},
		scope: (basePath) => guard(navigator.scope(basePath)),
	});

	return {
		navigator: guard(source),
		revoke: () => {
			revoked = true;
			for (const removeListener of removeListeners) {
				removeListener();
			}
			removeListeners.clear();
		},
	};
};
