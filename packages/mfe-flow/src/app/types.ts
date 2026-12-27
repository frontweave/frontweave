import type { Navigator } from '../router/types.js';

export type MountContext<Props extends object> = {
	element: HTMLElement;
	navigator: Navigator;
	props: Props;
	onError(error: unknown): void;
};

export type MountedApp<Props extends object> = {
	update(props: Props): void;
	unmount(): void | Promise<void>;
};

export type RemoteApp<Props extends object> = {
	mount(context: MountContext<Props>): MountedApp<Props> | Promise<MountedApp<Props>>;
};

export type RemoteAppMount<Props extends object> = {
	update(props: Props): void;
	unmount(): void;
};

export type MountRemoteAppOptions<Props extends object> = {
	container: HTMLElement;
	load(): Promise<RemoteApp<Props>>;
	navigator: Navigator;
	props: Props;
	onReady(): void;
	onError(error: unknown): void;
};
