import type { ExternalNavigator, Navigator, NavigationUpdate } from './types.js';

export const createExternalNavigator = (navigator: Navigator): ExternalNavigator => {
	let writing = false;
	let skipNextPop = false;

	const write = (action: () => void): void => {
		writing = true;
		try {
			action();
		} finally {
			writing = false;
		}
	};

	const shouldNotify = (update: NavigationUpdate): boolean => {
		if (writing) {
			return false;
		}
		if (update.action === 'pop' && skipNextPop) {
			skipNextPop = false;
			return false;
		}
		return true;
	};

	return {
		get path() {
			return navigator.path;
		},
		get state() {
			return navigator.state;
		},
		push: (path, state) => write(() => navigator.push(path, state)),
		replace: (path, state) => write(() => navigator.replace(path, state)),
		createHref: (path) => navigator.createHref(path),
		go(delta, options = {}) {
			if (options.silent === true && delta !== 0) {
				skipNextPop = true;
			}
			navigator.go(delta);
		},
		subscribe: (listener) =>
			navigator.subscribe((update) => {
				if (shouldNotify(update)) {
					listener(update);
				}
			}),
	};
};
