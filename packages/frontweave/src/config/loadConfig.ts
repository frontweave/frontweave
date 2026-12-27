import { resolve } from 'node:path';
import { CONFIG_FILE } from './constants.js';
import { findConfig } from './findConfig.js';
import type { LoadedConfig } from './types.js';

export const loadConfig = (from: string): LoadedConfig => {
	const loaded = findConfig(from);
	if (loaded === undefined) {
		throw new Error(
			`${CONFIG_FILE} not found from ${resolve(from)}: create ${CONFIG_FILE} at the workspace root, or pass the options explicitly`,
		);
	}
	return loaded;
};
