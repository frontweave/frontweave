import { remoteUrlVariable, type RemoteConfig } from '../config/index.js';
import type { RemoteDefinition } from '../runtime/types.js';
import { localUrlOf } from './localUrl.js';
import { parseLocalRemotes } from './resolveRemotes.js';

type Command = 'build' | 'serve';

type Env = Readonly<Record<string, string | undefined>>;

const nonEmpty = (value: string | undefined): string | undefined => (value === undefined || value === '' ? undefined : value);

const checkLocalNames = (remotes: Record<string, RemoteConfig>, locals: readonly string[]): void => {
	for (const name of locals) {
		if (!Object.hasOwn(remotes, name)) {
			throw new Error(`mfeHost: unknown local remote "${name}": use one of ${Object.keys(remotes).join(', ')} in MFE_LOCAL`);
		}
	}
};

const localUrlFor = (name: string, remote: RemoteConfig): string => {
	const url = localUrlOf(remote.port);
	if (url === undefined) {
		throw new Error(`mfeHost: local remote "${name}" has no path and port in mfe.json to run it locally`);
	}
	return url;
};

const deployedUrlFor = (name: string, remote: RemoteConfig, command: Command, env: Env): string => {
	const variable = remoteUrlVariable(name);
	const url = nonEmpty(env[variable]) ?? remote.url ?? (command === 'serve' ? localUrlOf(remote.port) : undefined);
	if (url === undefined) {
		throw new Error(`mfeHost: remote "${name}" has no url: set ${variable} or "url" for it in mfe.json`);
	}
	return url;
};

const urlFor = (name: string, remote: RemoteConfig, command: Command, env: Env, locals: readonly string[]): string =>
	command === 'serve' && locals.includes(name) ? localUrlFor(name, remote) : deployedUrlFor(name, remote, command, env);

export const resolveConfigRemotes = (
	remotes: Record<string, RemoteConfig>,
	command: Command,
	env: Env,
): Record<string, RemoteDefinition> => {
	const locals = command === 'serve' ? parseLocalRemotes(env.MFE_LOCAL) : [];
	checkLocalNames(remotes, locals);
	return Object.fromEntries(
		Object.entries(remotes).map(([name, remote]): [string, RemoteDefinition] => [
			name,
			{ url: urlFor(name, remote, command, env, locals) },
		]),
	);
};
