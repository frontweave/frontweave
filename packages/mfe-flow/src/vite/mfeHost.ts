import { federation } from '@module-federation/vite';
import type { PluginOption } from 'vite';
import { createFederationDefaults } from './federationDefaults.js';
import { createRemotesModule } from './remotesModule.js';
import { parseLocalRemotes } from './resolveRemotes.js';
import type { HostOptions } from './types.js';

export const mfeHost = (options: HostOptions): PluginOption[] => [
	...federation({
		...createFederationDefaults(options.shared),
		name: options.name,
	}),
	createRemotesModule(options.remotes, options.localRemotes ?? parseLocalRemotes(process.env.MFE_LOCAL)),
];
