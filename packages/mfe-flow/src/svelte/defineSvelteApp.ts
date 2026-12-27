import { mount, unmount, type Component } from 'svelte';
import { writable } from 'svelte/store';
import type { MountContext, MountedApp, RemoteApp } from '../app/index.js';
import { appContextKey } from './appContext.js';
import { createReactiveProps, type SvelteAppProps } from './reactiveProps.js';

export const defineSvelteApp = <Props extends object>(
	component: Component<SvelteAppProps<Props>>,
): RemoteApp<Props> => ({
	mount: ({ element, navigator, platform, portalContainer, props }: MountContext<Props>): MountedApp<Props> => {
		const store = writable<Props>(props);
		const instance = mount(component, {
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
