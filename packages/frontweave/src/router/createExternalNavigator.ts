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
		push: (path, state) => write(() => navigator.push(path, state, { force: true })),
		replace: (path, state) => write(() => navigator.replace(path, state, { force: true })),
		createHref: (path) => navigator.createHref(path),
		go(delta, options = {}) {
			const silent = options.silent === true;
			if (silent && delta !== 0) {
				skipNextPop = true;
			}
			navigator.go(delta, { force: silent });
		},
		subscribe: (listener) =>
			navigator.subscribe((update) => {
				if (shouldNotify(update)) {
					listener(update);
				}
			}),
	};
};
