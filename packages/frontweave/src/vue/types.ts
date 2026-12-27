import type { App } from 'vue';
import type { RegisteredPlatform } from '../index.js';
import type { Navigator } from '../router/index.js';

export type VueSetupContext = { navigator: Navigator; platform: RegisteredPlatform };

export type VueAppOptions = {
	setup?(app: App, context: VueSetupContext): void | Promise<void>;
};
