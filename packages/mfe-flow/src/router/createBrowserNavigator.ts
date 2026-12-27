import { createBlockers } from './createBlockers.js';
import { createScopedNavigator } from './createScopedNavigator.js';
import { createUnloadGuard } from './createUnloadGuard.js';
import { notifyListeners } from './notifyListeners.js';
import { leavesPathname, normalizeBase } from './paths.js';
import { runNavigation } from './runNavigation.js';
import type { BrowserNavigator, NavigateOptions, NavigationBlocker, NavigationUpdate } from './types.js';

type HistoryEntry = { index: number; state: unknown };

type Snapshot = { path: string; state: unknown };

type Listener = (update: NavigationUpdate) => void;

type Perform = () => void;

const readEntry = (value: unknown): HistoryEntry | undefined => {
	if (typeof value !== 'object' || value === null || !('index' in value) || typeof value.index !== 'number') {
		return undefined;
	}
	return { index: value.index, state: 'state' in value ? value.state : undefined };
};

const currentPath = (): string => `${window.location.pathname}${window.location.search}${window.location.hash}`;

const readSnapshot = (): Snapshot => ({ path: currentPath(), state: readEntry(window.history.state)?.state });

export const createBrowserNavigator = (): BrowserNavigator => {
	const listeners = new Set<Listener>();
	const blockers = createBlockers();
	const unloadGuard = createUnloadGuard(blockers);
	const initialEntry = readEntry(window.history.state);
	let index = initialEntry?.index ?? 0;
	if (initialEntry === undefined) {
		window.history.replaceState({ index, state: undefined }, '');
	}
	let current = readSnapshot();
	let reverting: { delta: number } | undefined;
	let forcedPop = false;

	const commit = (update: NavigationUpdate): void => {
		current = readSnapshot();
		notifyListeners(listeners, update);
	};

	const navigate = (path: string, options: NavigateOptions | undefined, perform: Perform): void => {
		runNavigation(blockers, current.path, path, options, perform);
	};

	const continueRevert = (entry: HistoryEntry | undefined, delta: number): void => {
		const remaining = entry === undefined ? 0 : index - entry.index;
		if (remaining !== 0) {
			window.history.go(remaining);
			return;
		}
		reverting = undefined;
		blockers.run(() => browser.go(delta, { force: true }));
	};

	const onPopState = (): void => {
		const entry = readEntry(window.history.state);
		if (reverting !== undefined) {
			continueRevert(entry, reverting.delta);
			return;
		}
		const delta = entry === undefined ? 0 : entry.index - index;
		const forced = forcedPop;
		forcedPop = false;
		if (!forced && delta !== 0 && leavesPathname(current.path, currentPath()) && blockers.hasDirty()) {
			reverting = { delta };
			window.history.go(-delta);
			return;
		}
		if (entry !== undefined) {
			index = entry.index;
		}
		commit({ path: currentPath(), state: entry?.state, action: 'pop', delta });
	};

	window.addEventListener('popstate', onPopState);

	const addBlocker = (blocker: NavigationBlocker): (() => void) => {
		const removeBlocker = blockers.add(blocker);
		unloadGuard.sync();
		return () => {
			removeBlocker();
			unloadGuard.sync();
		};
	};

	const browser: BrowserNavigator = {
		get root() {
			return browser;
		},
		get path() {
			return reverting === undefined ? currentPath() : current.path;
		},
		get state() {
			return reverting === undefined ? readEntry(window.history.state)?.state : current.state;
		},
		push(path, state, options) {
			navigate(path, options, () => {
				index += 1;
				window.history.pushState({ index, state }, '', path);
				commit({ path: currentPath(), state, action: 'push', delta: 1 });
			});
		},
		replace(path, state, options) {
			navigate(path, options, () => {
				window.history.replaceState({ index, state }, '', path);
				commit({ path: currentPath(), state, action: 'replace', delta: 0 });
			});
		},
		go(delta, options) {
			if (options?.force === true && delta !== 0) {
				forcedPop = true;
			}
			window.history.go(delta);
		},
		createHref: (path) => path,
		subscribe(listener) {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		},
		block: addBlocker,
		scope: (basePath) => createScopedNavigator(browser, normalizeBase(basePath)),
		destroy() {
			window.removeEventListener('popstate', onPopState);
			unloadGuard.dispose();
		},
	};

	return browser;
};
