import { existsSync, readdirSync, statSync } from 'node:fs';
import { posix, resolve } from 'node:path';
import type { MfeConfig } from '../../config/index.js';
import { CliError } from '../errors.js';

const NAME_PATTERN = /^[a-z][a-z0-9-]*$/;
const SHELL_NAME = 'shell';

export const validateRemoteName = (name: string, config: MfeConfig): void => {
	if (!NAME_PATTERN.test(name)) {
		throw new CliError(
			`Invalid remote name "${name}": use lowercase letters, digits and dashes, starting with a letter`,
		);
	}
	if (name === SHELL_NAME) {
		throw new CliError(`The name "${SHELL_NAME}" is reserved for the shell`);
	}
	if (Object.hasOwn(config.remotes, name)) {
		throw new CliError(`Remote "${name}" already exists in mfe.json`);
	}
};

export const remoteFolder = (name: string, path: string | undefined, shellPath: string): string =>
	posix.normalize(path ?? posix.join(posix.dirname(shellPath), name));

export const ensureFolderAvailable = (root: string, folder: string): void => {
	const directory = resolve(root, folder);
	if (!existsSync(directory)) {
		return;
	}
	if (!statSync(directory).isDirectory() || readdirSync(directory).length > 0) {
		throw new CliError(`Folder ${folder} already exists and is not empty`);
	}
};
