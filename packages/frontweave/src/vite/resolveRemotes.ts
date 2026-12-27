import type { RemoteDefinition } from '../runtime/types.js';
import type { HostRemote } from './types.js';

const findLocalUrl = (remotes: Record<string, HostRemote>, name: string): string => {
	const remote: HostRemote | undefined = Object.hasOwn(remotes, name) ? remotes[name] : undefined;
	if (!remote) {
		throw new Error(`mfeHost: unknown local remote "${name}"`);
	}
	if (!remote.localUrl) {
		throw new Error(`mfeHost: local remote "${name}" has no localUrl`);
	}
	return remote.localUrl;
};

export const resolveRemotes = (
	remotes: Record<string, HostRemote>,
	localRemotes: string[],
): Record<string, RemoteDefinition> => {
	const localUrls = new Map(localRemotes.map((name): [string, string] => [name, findLocalUrl(remotes, name)]));
	return Object.fromEntries(
		Object.entries(remotes).map(([name, remote]): [string, RemoteDefinition] => [
			name,
			{ url: localUrls.get(name) ?? remote.url },
		]),
	);
};

export const parseLocalRemotes = (value: string | undefined): string[] =>
	(value ?? '')
		.split(',')
		.map((name) => name.trim())
		.filter((name) => name !== '');
