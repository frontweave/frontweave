import type { LoadedConfig } from '../../config/index.js';
import { CliError, formatChoices } from '../errors.js';
import { appDirectory, listRemotes, type ListedRemote } from '../workspace.js';

export type LocalApp = { name: string; directory: string; port: number };

const localAppOf = (loaded: LoadedConfig, { name, remote }: ListedRemote): LocalApp | undefined =>
	remote.path === undefined || remote.port === undefined
		? undefined
		: { name, directory: appDirectory(loaded, remote.path), port: remote.port };

const requireLocalApp = (loaded: LoadedConfig, remotes: readonly ListedRemote[], name: string): LocalApp => {
	const match = remotes.find((item) => item.name === name);
	if (match === undefined) {
		throw new CliError(
			`Unknown remote "${name}". Remotes in mfe.json: ${formatChoices(remotes.map((item) => item.name))}`,
		);
	}
	const app = localAppOf(loaded, match);
	if (app === undefined) {
		const runnable = remotes.flatMap((item) => localAppOf(loaded, item) ?? []);
		throw new CliError(
			`Remote "${name}" has no path in mfe.json, so it cannot run locally. Remotes with a path: ${formatChoices(runnable.map((item) => item.name))}`,
		);
	}
	return app;
};

export const selectLocalApps = (loaded: LoadedConfig, names: readonly string[]): LocalApp[] => {
	const remotes = listRemotes(loaded);
	if (names.length === 0) {
		return remotes.flatMap((listed) => localAppOf(loaded, listed) ?? []);
	}
	return [...new Set(names)].map((name) => requireLocalApp(loaded, remotes, name));
};
