import { federation } from '@module-federation/vite';
import type { PluginOption } from 'vite';
import { createFederationDefaults } from './federationDefaults.js';
import { createRemoteConfigPlugin } from './remoteConfigPlugin.js';
import type { RemoteOptions } from './types.js';

export const mfeRemote = (options: RemoteOptions): PluginOption[] => [
	...federation({
		...createFederationDefaults(options.shared),
		name: options.name,
		exposes: options.exposes,
		filename: 'remoteEntry-[hash].js',
		manifest: true,
	}),
	createRemoteConfigPlugin(),
];
