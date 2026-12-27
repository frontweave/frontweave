import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { RemoteConfig } from '../../config/index.js';

export const DEFAULT_EXPOSE = './App';

const APP_FILES = ['src/App.tsx', 'src/App.ts', 'src/App.jsx', 'src/App.js'];

export const declaredExposes = (directory: string, remote: RemoteConfig): Record<string, string> | undefined => {
	if (remote.exposes !== undefined) {
		return remote.exposes;
	}
	const appFile = APP_FILES.find((file) => existsSync(join(directory, file)));
	return appFile === undefined ? undefined : { [DEFAULT_EXPOSE]: `./${appFile}` };
};

export const expectedExposeNames = (remote: RemoteConfig): string[] =>
	remote.exposes === undefined ? [DEFAULT_EXPOSE] : Object.keys(remote.exposes);
