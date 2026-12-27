import { existsSync, readdirSync, statSync } from 'node:fs';
import { findConfigFile } from '../../config/index.js';
import { CliError } from '../errors.js';

const GIT_FOLDER = '.git';

export const ensureFolderForWorkspace = (directory: string, folder: string): void => {
	if (!existsSync(directory)) {
		return;
	}
	const isEmpty =
		statSync(directory).isDirectory() && readdirSync(directory).every((entry) => entry === GIT_FOLDER);
	if (!isEmpty) {
		throw new CliError(`Folder ${folder} already exists and is not empty`);
	}
};

export const ensureNoWorkspaceAbove = (directory: string): void => {
	const file = findConfigFile(directory);
	if (file !== undefined) {
		throw new CliError(`${file} already exists: use mfe add to create a remote`);
	}
};
