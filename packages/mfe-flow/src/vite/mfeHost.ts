import { federation } from '@module-federation/vite';
import type { PluginOption } from 'vite';
import { loadConfig, readPackageDependencies, remoteTitle, type RemoteConfig } from '../config/index.js';
import { createAppSettingsPlugin } from './appSettingsPlugin.js';
import { resolveConfigRemotes } from './configRemotes.js';
import { resolveShared } from './dependencyDefaults.js';
import { createFederationDefaults } from './federationDefaults.js';
import { createRemotesModule, type RemoteListEntry } from './remotesModule.js';
import { parseLocalRemotes, resolveRemotes } from './resolveRemotes.js';
import type { ConfigOptions, HostOptions } from './types.js';

const SHELL_NAME = 'shell';

const explicitHost = (options: HostOptions): PluginOption[] => {
	const localRemotes = options.localRemotes ?? parseLocalRemotes(process.env.MFE_LOCAL);
	const remoteList = Object.keys(options.remotes).map((name): RemoteListEntry => ({ name, title: remoteTitle(name) }));
	return [
		...federation({
			...createFederationDefaults(options.shared),
			name: options.name,
		}),
		createRemotesModule(remoteList, (command) =>
			resolveRemotes(options.remotes, command === 'serve' ? localRemotes : []),
		),
	];
};

const configuredHost = (options: ConfigOptions): PluginOption[] => {
	const directory = process.cwd();
	const loaded = loadConfig(directory);
	const dependencies = readPackageDependencies(directory);
	const remotes: Record<string, RemoteConfig> = loaded.config.remotes;
	const remoteList = Object.entries(remotes).map(
		([name, remote]): RemoteListEntry => ({ name, title: remoteTitle(name, remote.title) }),
	);
	return [
		...federation({
			...createFederationDefaults(resolveShared(dependencies, options.shared)),
			name: SHELL_NAME,
		}),
		createRemotesModule(remoteList, (command) => resolveConfigRemotes(remotes, command, process.env)),
		createAppSettingsPlugin(loaded.config.shell, dependencies),
	];
};

export const mfeHost = (options: HostOptions | ConfigOptions = {}): PluginOption[] =>
	'name' in options ? explicitHost(options) : configuredHost(options);
