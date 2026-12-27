import { mount, unmount, type Component } from 'svelte';
import { writable } from 'svelte/store';
import type { MountContext, MountedApp, RemoteApp } from '../app/index.js';
import { createReactiveProps, type SvelteAppProps } from './reactiveProps.js';

export const defineSvelteApp = <Props extends object>(
	component: Component<SvelteAppProps<Props>>,
): RemoteApp<Props> => ({
	mount: ({ element, navigator, props }: MountContext<Props>): MountedApp<Props> => {
		const store = writable<Props>(props);
		const instance = mount(component, { target: element, props: createReactiveProps(store, navigator) });
		return {
			update: (nextProps) => store.set(nextProps),
			unmount: () => unmount(instance),
		};
	},
});
