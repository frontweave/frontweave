import { resolve } from 'node:path';
import { loadConfig, type LoadedConfig, type RemoteConfig } from '../config/index.js';
import { CliError, errorMessage } from './errors.js';

export type ListedRemote = { name: string; remote: RemoteConfig };

export const loadWorkspace = (cwd: string): LoadedConfig => {
	try {
		return loadConfig(cwd);
	} catch (error) {
		throw new CliError(errorMessage(error));
	}
};

export const listRemotes = (loaded: LoadedConfig): ListedRemote[] =>
	Object.entries(loaded.config.remotes).map(([name, remote]) => ({ name, remote }));

export const appDirectory = (loaded: LoadedConfig, relativePath: string): string => resolve(loaded.root, relativePath);

export const shellDirectory = (loaded: LoadedConfig): string => appDirectory(loaded, loaded.config.shell.path);
