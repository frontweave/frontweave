import { existsSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CliError } from './errors.js';
import { readJsonObject, stringField } from './json.js';

const PACKAGE_NAME = 'frontweave';

const isPackageRoot = (directory: string): boolean => {
	const manifest = join(directory, 'package.json');
	return existsSync(manifest) && stringField(readJsonObject(manifest), 'name') === PACKAGE_NAME;
};

const findPackageRoot = (directory: string): string => {
	if (isPackageRoot(directory)) {
		return directory;
	}
	const parent = dirname(directory);
	if (parent === directory) {
		throw new CliError(`No ${PACKAGE_NAME} package.json found above ${directory}`);
	}
	return findPackageRoot(parent);
};

const packageVersion = (root: string): string => {
	const manifest = join(root, 'package.json');
	const version = stringField(readJsonObject(manifest), 'version');
	if (version === undefined) {
		throw new CliError(`${manifest} has no version`);
	}
	return version;
};

export const frontweaveSpecifier = (): string => {
	const root = findPackageRoot(dirname(fileURLToPath(import.meta.url)));
	return root.split(sep).includes('node_modules') ? packageVersion(root) : `file:${root}`;
};
