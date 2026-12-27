export type NavigationAction = 'push' | 'replace' | 'pop';

export type NavigationUpdate = { path: string; state: unknown; action: NavigationAction; delta: number };

export type NavigateOptions = { force?: boolean };

export type BlockedNavigation = { proceed(): void; cancel(): void };

export type NavigationBlocker = { isDirty(): boolean; onBlocked(navigation: BlockedNavigation): void };

export type Navigator = {
	readonly path: string;
	readonly state: unknown;
	readonly root: Navigator;
	push(path: string, state?: unknown, options?: NavigateOptions): void;
	replace(path: string, state?: unknown, options?: NavigateOptions): void;
	go(delta: number, options?: NavigateOptions): void;
	createHref(path: string): string;
	subscribe(listener: (update: NavigationUpdate) => void): () => void;
	scope(basePath: string): Navigator;
	block(blocker: NavigationBlocker): () => void;
};

export type BrowserNavigator = Navigator & { destroy(): void };

export type ExternalNavigator = Pick<Navigator, 'path' | 'state' | 'push' | 'replace' | 'createHref' | 'subscribe'> & {
	go(delta: number, options?: { silent?: boolean }): void;
};
