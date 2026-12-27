import { existsSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import type { FoundRemote, LoadedConfig } from './types.js';

const realPath = (path: string): string => (existsSync(path) ? realpathSync(path) : resolve(path));

export const findRemoteByPath = (loaded: LoadedConfig, directory: string): FoundRemote | undefined => {
	const target = realPath(directory);
	for (const [name, remote] of Object.entries(loaded.config.remotes)) {
		if (remote.path !== undefined && realPath(resolve(loaded.root, remote.path)) === target) {
			return { name, remote };
		}
	}
	return undefined;
};
