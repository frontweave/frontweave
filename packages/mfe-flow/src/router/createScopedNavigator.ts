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
		get path() {
			return readInside().path;
		},
		get state() {
			return readInside().state;
		},
		push(path, state) {
			root.push(joinPath(base, path), state);
			readInside();
		},
		replace(path, state) {
			root.replace(joinPath(base, path), state);
			readInside();
		},
		go: (delta) => root.go(delta),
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
	};
};
