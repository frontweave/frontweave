import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { CONFIG_FILE } from './constants.js';
import { parseConfig } from './parseConfig.js';
import type { LoadedConfig } from './types.js';

export const findConfigFile = (directory: string): string | undefined => {
	const candidate = join(directory, CONFIG_FILE);
	if (existsSync(candidate)) {
		return candidate;
	}
	const parent = dirname(directory);
	return parent === directory ? undefined : findConfigFile(parent);
};

const readJson = (file: string): unknown => {
	const text = readFileSync(file, 'utf8');
	try {
		const value: unknown = JSON.parse(text);
		return value;
	} catch (error) {
		const reason = error instanceof Error ? error.message : String(error);
		throw new Error(`${CONFIG_FILE}: invalid JSON in ${file}: ${reason}`);
	}
};

export const findConfig = (from: string): LoadedConfig | undefined => {
	const file = findConfigFile(resolve(from));
	if (file === undefined) {
		return undefined;
	}
	return { file, root: dirname(file), config: parseConfig(readJson(file)) };
};
