import { join } from 'node:path';
import type { LoadedConfig } from '../../config/index.js';
import { CliError } from '../errors.js';
import { readJsonObject, stringField } from '../json.js';
import { shellDirectory } from '../workspace.js';

export const readShellPackageName = (loaded: LoadedConfig): string => {
	const name = stringField(readJsonObject(join(shellDirectory(loaded), 'package.json')), 'name');
	if (name === undefined) {
		throw new CliError('The package.json of the shell has no name');
	}
	return name;
};

export const remotePackageName = (shellName: string, remoteName: string): string => {
	const scope = shellName.startsWith('@') ? shellName.split('/')[0] : undefined;
	return scope === undefined ? remoteName : `${scope}/${remoteName}`;
};
