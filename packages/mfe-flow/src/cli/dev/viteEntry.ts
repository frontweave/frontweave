import { dirname, join } from 'node:path';
import { CliError } from '../errors.js';
import { isJsonObject, readJsonObject, stringField } from '../json.js';
import { findPackageManifest } from '../resolve.js';

export const viteEntry = (directory: string): string => {
	const packageFile = findPackageManifest(directory, 'vite');
	if (packageFile === undefined) {
		throw new CliError(`vite is not installed for ${directory}. Install the dependencies of this app first.`);
	}
	const bin = readJsonObject(packageFile).bin;
	const entry = isJsonObject(bin) ? stringField(bin, 'vite') : undefined;
	if (entry === undefined) {
		throw new CliError(`vite declares no bin entry in ${packageFile}`);
	}
	return join(dirname(packageFile), entry);
};
