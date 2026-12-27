import { createBlockers } from './createBlockers.js';
import { createScopedNavigator } from './createScopedNavigator.js';
import { notifyListeners } from './notifyListeners.js';
import { normalizeBase } from './paths.js';
import { runNavigation } from './runNavigation.js';
import type { NavigateOptions, NavigationBlocker, NavigationUpdate, Navigator } from './types.js';

export type MemoryNavigatorOptions = { root: Navigator; initialPath?: string };

type MemoryEntry = { path: string; state: unknown };

type Listener = (update: NavigationUpdate) => void;

export const createMemoryNavigator = (options: MemoryNavigatorOptions): Navigator => {
	const root = options.root.root;
	const listeners = new Set<Listener>();
	const blockers = createBlockers();
	const entries: MemoryEntry[] = [{ path: options.initialPath ?? '/', state: undefined }];
	let index = 0;

	const entryAt = (position: number): MemoryEntry | undefined => entries[position];

	const currentEntry = (): MemoryEntry => {
		const entry = entryAt(index);
		if (entry === undefined) {
			throw new Error('Memory navigator has no current entry');
		}
		return entry;
	};

	const navigate = (path: string, navigateOptions: NavigateOptions | undefined, perform: () => void): void => {
		runNavigation(blockers, currentEntry().path, path, navigateOptions, perform);
	};

	const addBlocker = (blocker: NavigationBlocker): (() => void) => {
		const removeOwnBlocker = blockers.add(blocker);
		const removeRootBlocker = root.block(blocker);
		return () => {
			removeOwnBlocker();
			removeRootBlocker();
		};
	};

	const memory: Navigator = {
		root,
		get path() {
			return currentEntry().path;
		},
		get state() {
			return currentEntry().state;
		},
		push(path, state, navigateOptions) {
			navigate(path, navigateOptions, () => {
				entries.splice(index + 1);
				entries.push({ path, state });
				index = entries.length - 1;
				notifyListeners(listeners, { path, state, action: 'push', delta: 1 });
			});
		},
		replace(path, state, navigateOptions) {
			navigate(path, navigateOptions, () => {
				entries[index] = { path, state };
				notifyListeners(listeners, { path, state, action: 'replace', delta: 0 });
			});
		},
		go(delta, navigateOptions) {
			const position = index + delta;
			const target = entryAt(position);
			if (target === undefined) {
				return;
			}
			navigate(target.path, navigateOptions, () => {
				index = position;
				notifyListeners(listeners, { path: target.path, state: target.state, action: 'pop', delta });
			});
		},
		createHref: (path) => `#${path}`,
		subscribe(listener) {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		},
		scope: (basePath) => createScopedNavigator(memory, normalizeBase(basePath)),
		block: addBlocker,
	};

	return memory;
};
