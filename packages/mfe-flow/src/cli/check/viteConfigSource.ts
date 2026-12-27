import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const VITE_CONFIG_FILES = ['vite.config.ts', 'vite.config.mts', 'vite.config.js', 'vite.config.mjs'];

export const viteConfigSource = (directory: string): string | undefined => {
	const file = VITE_CONFIG_FILES.map((name) => join(directory, name)).find((path) => existsSync(path));
	return file === undefined ? undefined : readFileSync(file, 'utf8');
};
