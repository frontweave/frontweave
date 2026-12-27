import { federation } from '@module-federation/vite';
import type { PluginOption } from 'vite';
import { findRemoteByPath, loadConfig, readPackageDependencies } from '../config/index.js';
import { createAppSettingsPlugin } from './appSettingsPlugin.js';
import { resolveShared } from './dependencyDefaults.js';
import { createFederationDefaults } from './federationDefaults.js';
import { resolveExposes } from './resolveExposes.js';
import { createRemoteConfigPlugin } from './remoteConfigPlugin.js';
import type { ConfigOptions, RemoteOptions } from './types.js';

const explicitRemote = (options: RemoteOptions): PluginOption[] => [
	...federation({
		...createFederationDefaults(options.shared),
		name: options.name,
		exposes: options.exposes,
		filename: 'remoteEntry-[hash].js',
		manifest: true,
	}),
	createRemoteConfigPlugin(),
];

const configuredRemote = (options: ConfigOptions): PluginOption[] => {
	const directory = process.cwd();
	const loaded = loadConfig(directory);
	const found = findRemoteByPath(loaded, directory);
	if (found === undefined) {
		throw new Error(`mfeRemote: no remote in mfe.json has the path ${directory}: add this app to "remotes" in mfe.json`);
	}
	const dependencies = readPackageDependencies(directory);
	return [
		...federation({
			...createFederationDefaults(resolveShared(dependencies, options.shared)),
			name: found.name,
			exposes: resolveExposes(directory, found.remote.exposes),
			filename: 'remoteEntry-[hash].js',
			manifest: true,
		}),
		createAppSettingsPlugin(found.remote, dependencies),
		createRemoteConfigPlugin(),
	];
};

export const mfeRemote = (options: RemoteOptions | ConfigOptions = {}): PluginOption[] =>
	'name' in options ? explicitRemote(options) : configuredRemote(options);
