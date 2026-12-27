import type { ModuleFederationOptions } from '@module-federation/vite';

type SharedSettings = { singleton: true; eager: boolean };

type FederationDefaults = Pick<ModuleFederationOptions, 'shared' | 'shareStrategy' | 'dts' | 'dev'>;

const evaluatedAtModuleScope = 'react';

const createSharedSettings = (name: string): SharedSettings => ({
	singleton: true,
	eager: name === evaluatedAtModuleScope,
});

export const createFederationDefaults = (shared: string[]): FederationDefaults => ({
	shared: Object.fromEntries(shared.map((name): [string, SharedSettings] => [name, createSharedSettings(name)])),
	shareStrategy: 'loaded-first',
	dts: false,
	dev: { remoteHmr: true },
});
