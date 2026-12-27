import { createApp, h, shallowReactive, type Component } from 'vue';
import type { MountContext, MountedApp, RemoteApp } from '../app/index.js';
import { createIdPrefix } from '../app/createIdPrefix.js';
import { appContextKey } from './appContext.js';
import type { VueAppOptions } from './types.js';

const replaceProps = (target: Record<string, unknown>, next: object): void => {
	for (const key of Object.keys(target)) {
		delete target[key];
	}
	Object.assign(target, next);
};

export const defineVueApp = <Props extends object>(
	component: Component,
	options: VueAppOptions = {},
): RemoteApp<Props> => ({
	mount: async ({ element, navigator, platform, portalContainer, props }: MountContext<Props>): Promise<MountedApp<Props>> => {
		const reactiveProps = shallowReactive<Record<string, unknown>>({});
		replaceProps(reactiveProps, props);
		const app = createApp(() => h(component, { ...reactiveProps }));
		app.config.idPrefix = createIdPrefix();
		app.provide(appContextKey, { platform, navigator, portalContainer });
		await options.setup?.(app, { navigator, platform });
		app.mount(element);
		return {
			update: (nextProps) => replaceProps(reactiveProps, nextProps),
			unmount: () => app.unmount(),
		};
	},
});
