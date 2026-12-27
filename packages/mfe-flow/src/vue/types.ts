import type { App } from 'vue';
import type { Navigator } from '../router/index.js';

export type VueSetupContext = { navigator: Navigator };

export type VueAppOptions = {
	setup?(app: App, context: VueSetupContext): void | Promise<void>;
};
