import { createScopedNavigator } from './createScopedNavigator.js';
import { normalizeBase } from './paths.js';
import type { BrowserNavigator, NavigationUpdate } from './types.js';

type HistoryEntry = { index: number; state: unknown };

type Listener = (update: NavigationUpdate) => void;

const readEntry = (value: unknown): HistoryEntry | undefined => {
	if (typeof value !== 'object' || value === null || !('index' in value) || typeof value.index !== 'number') {
		return undefined;
	}
	return { index: value.index, state: 'state' in value ? value.state : undefined };
};

const currentPath = (): string => `${window.location.pathname}${window.location.search}${window.location.hash}`;

export const createBrowserNavigator = (): BrowserNavigator => {
	const listeners = new Set<Listener>();
	const initialEntry = readEntry(window.history.state);
	let index = initialEntry?.index ?? 0;
	if (initialEntry === undefined) {
		window.history.replaceState({ index, state: undefined }, '');
	}

	const notify = (update: NavigationUpdate): void => {
		for (const listener of [...listeners]) {
			if (listeners.has(listener)) {
				listener(update);
			}
		}
	};

	const onPopState = (): void => {
		const entry = readEntry(window.history.state);
		const delta = entry === undefined ? 0 : entry.index - index;
		if (entry !== undefined) {
			index = entry.index;
		}
		notify({ path: currentPath(), state: entry?.state, action: 'pop', delta });
	};

	window.addEventListener('popstate', onPopState);

	const browser: BrowserNavigator = {
		get path() {
			return currentPath();
		},
		get state() {
			return readEntry(window.history.state)?.state;
		},
		push(path, state) {
			index += 1;
			window.history.pushState({ index, state }, '', path);
			notify({ path: currentPath(), state, action: 'push', delta: 1 });
		},
		replace(path, state) {
			window.history.replaceState({ index, state }, '', path);
			notify({ path: currentPath(), state, action: 'replace', delta: 0 });
		},
		go(delta) {
			window.history.go(delta);
		},
		createHref: (path) => path,
		subscribe(listener) {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		},
		scope: (basePath) => createScopedNavigator(browser, normalizeBase(basePath)),
		destroy() {
			window.removeEventListener('popstate', onPopState);
		},
	};

	return browser;
};
