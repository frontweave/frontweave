import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { readPackageDependencies } from '../config/index.js';
import { readJsonObject, stringField } from './json.js';

export type Dependencies = Readonly<Record<string, string>>;

export const findPackageManifest = (directory: string, packageName: string): string | undefined => {
	const manifest = join(directory, 'node_modules', packageName, 'package.json');
	if (existsSync(manifest)) {
		return manifest;
	}
	const parent = dirname(directory);
	return parent === directory ? undefined : findPackageManifest(parent, packageName);
};

export const declaredDependencies = (directory: string): Dependencies =>
	existsSync(join(directory, 'package.json')) ? readPackageDependencies(directory) : {};

export const hasDependency = (directory: string, name: string): boolean =>
	Object.hasOwn(declaredDependencies(directory), name);

export const installedVersion = (directory: string, packageName: string): string | undefined => {
	const manifest = findPackageManifest(directory, packageName);
	return manifest === undefined ? undefined : stringField(readJsonObject(manifest), 'version');
};
