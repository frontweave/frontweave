export type NavigationAction = 'push' | 'replace' | 'pop';

export type NavigationUpdate = { path: string; state: unknown; action: NavigationAction; delta: number };

export type Navigator = {
	readonly path: string;
	readonly state: unknown;
	push(path: string, state?: unknown): void;
	replace(path: string, state?: unknown): void;
	go(delta: number): void;
	createHref(path: string): string;
	subscribe(listener: (update: NavigationUpdate) => void): () => void;
	scope(basePath: string): Navigator;
};

export type BrowserNavigator = Navigator & { destroy(): void };

export type ExternalNavigator = Pick<Navigator, 'path' | 'state' | 'push' | 'replace' | 'createHref' | 'subscribe'> & {
	go(delta: number, options?: { silent?: boolean }): void;
};
