import type { Navigator } from './types.js';

export type RevocableNavigator = { navigator: Navigator; revoke(): void };

export const createRevocableNavigator = (source: Navigator): RevocableNavigator => {
	const removals = new Set<() => void>();
	const guards = new WeakMap<Navigator, Navigator>();
	let revoked = false;

	const track = (remove: () => void): (() => void) => {
		removals.add(remove);
		return () => {
			removals.delete(remove);
			remove();
		};
	};

	const guard = (navigator: Navigator): Navigator => {
		const cached = guards.get(navigator);
		if (cached !== undefined) {
			return cached;
		}
		const guarded: Navigator = {
			get root() {
				return guard(navigator.root);
			},
			get path() {
				return navigator.path;
			},
			get state() {
				return navigator.state;
			},
			push(path, state, options) {
				if (!revoked) {
					navigator.push(path, state, options);
				}
			},
			replace(path, state, options) {
				if (!revoked) {
					navigator.replace(path, state, options);
				}
			},
			go(delta, options) {
				if (!revoked) {
					navigator.go(delta, options);
				}
			},
			createHref: (path) => navigator.createHref(path),
			subscribe(listener) {
				if (revoked) {
					return () => undefined;
				}
				return track(navigator.subscribe(listener));
			},
			block(blocker) {
				if (revoked) {
					return () => undefined;
				}
				return track(navigator.block(blocker));
			},
			scope: (basePath) => guard(navigator.scope(basePath)),
		};
		guards.set(navigator, guarded);
		return guarded;
	};

	return {
		navigator: guard(source),
		revoke: () => {
			revoked = true;
			for (const remove of removals) {
				remove();
			}
			removals.clear();
		},
	};
};
