import { CliError } from '../errors.js';

const NAME_SEPARATORS = /[^a-z0-9]+/g;
const EDGE_DASHES = /^-|-$/g;

export const workspaceNameOf = (folder: string, directoryName: string): string => {
	const name = directoryName.toLowerCase().replace(NAME_SEPARATORS, '-').replace(EDGE_DASHES, '');
	if (name === '') {
		throw new CliError(`Folder ${folder} gives no workspace name: choose a folder name with letters or digits`);
	}
	return name;
};
