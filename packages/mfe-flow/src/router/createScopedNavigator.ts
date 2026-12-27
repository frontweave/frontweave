import { joinPath, normalizeBase, relativePath } from './paths.js';
import type { Navigator } from './types.js';

type Snapshot = { path: string; state: unknown };

export const createScopedNavigator = (root: Navigator, base: string): Navigator => {
	let lastInside: Snapshot = { path: '/', state: undefined };

	const readInside = (): Snapshot => {
		const path = relativePath(base, root.path);
		if (path !== undefined) {
			lastInside = { path, state: root.state };
		}
		return lastInside;
	};

	readInside();

	return {
		root: root.root,
		get path() {
			return readInside().path;
		},
		get state() {
			return readInside().state;
		},
		push(path, state, options) {
			root.push(joinPath(base, path), state, options);
			readInside();
		},
		replace(path, state, options) {
			root.replace(joinPath(base, path), state, options);
			readInside();
		},
		go: (delta, options) => root.go(delta, options),
		createHref: (path) => root.createHref(joinPath(base, path)),
		subscribe: (listener) =>
			root.subscribe((update) => {
				const path = relativePath(base, update.path);
				if (path === undefined) {
					return;
				}
				lastInside = { path, state: update.state };
				listener({ ...update, path });
			}),
		scope: (basePath) => createScopedNavigator(root, normalizeBase(`${base}/${basePath}`)),
		block: (blocker) => root.block(blocker),
	};
};
