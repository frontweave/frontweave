import { mount, unmount, type Component } from 'svelte';
import { writable } from 'svelte/store';
import type { MountContext, MountedApp, RemoteApp } from '../app/index.js';
import { appContextKey } from './appContext.js';
import { createReactiveProps, type SvelteAppProps } from './reactiveProps.js';

type SvelteRoot<Props extends object> = Component<SvelteAppProps<Props>> | Component<Record<string, never>>;

export const defineSvelteApp = <Props extends object>(
	component: SvelteRoot<Props>,
): RemoteApp<Props> => ({
	mount: ({ element, navigator, platform, portalContainer, props }: MountContext<Props>): MountedApp<Props> => {
		const store = writable<Props>(props);
		const instance = mount(component as Component<SvelteAppProps<Props>>, {
			target: element,
			props: createReactiveProps(store, navigator),
			context: new Map([[appContextKey, { platform, navigator, portalContainer }]]),
		});
		return {
			update: (nextProps) => store.set(nextProps),
			unmount: () => unmount(instance),
		};
	},
});
