import type { RegisteredPlatform } from '../index.js';
import type { Navigator } from '../router/types.js';

export type PlatformOption = unknown extends RegisteredPlatform
	? { platform?: RegisteredPlatform }
	: { platform: RegisteredPlatform };

export type AppContext = {
	platform: RegisteredPlatform;
	navigator: Navigator;
	portalContainer: HTMLElement;
};

export type MountContext<Props extends object> = {
	element: HTMLElement;
	navigator: Navigator;
	platform: RegisteredPlatform;
	portalContainer: HTMLElement;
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

export type MountRemoteAppOptions<Props extends object> = PlatformOption & {
	container: HTMLElement;
	load(): Promise<RemoteApp<Props>>;
	navigator: Navigator;
	props: Props;
	onReady(): void;
	onPopupOpenChange?: ((open: boolean) => void) | undefined;
	onError(error: unknown): void;
};

export type StandaloneOptions<Props extends object> = PlatformOption & {
	container?: HTMLElement;
	props?: Props;
	onError?(error: unknown): void;
};
