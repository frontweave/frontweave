import { execCommand, type PackageManager } from '../packageManager.js';
import { SHELL_PORT } from './constants.js';

const PLAIN_PATH = /^[\w./~-]+$/;

const shellPath = (path: string): string => (PLAIN_PATH.test(path) ? path : `'${path.replaceAll("'", `'\\''`)}'`);

export const nextSteps = (changeDirectory: string | undefined, packageManager: PackageManager): string[] => {
	const exec = execCommand(packageManager);
	return [
		...(changeDirectory === undefined ? [] : [`cd ${shellPath(changeDirectory)}`]),
		`${packageManager} install`,
		`${exec} mfe dev`,
		`open http://localhost:${SHELL_PORT}`,
		`${exec} mfe add orders --vue`,
	];
};
