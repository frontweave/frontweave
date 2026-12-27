import type { Plugin, ResolvedConfig } from 'vite';
import type { RemoteDefinition } from '../runtime/types.js';

export type RemoteListEntry = { name: string; title: string };

type Command = ResolvedConfig['command'];

const VIRTUAL_ID = 'virtual:frontweave/remotes';
const RESOLVED_ID = `\0${VIRTUAL_ID}`;

const moduleSource = (definitions: Record<string, RemoteDefinition>, remoteList: readonly RemoteListEntry[]): string =>
	[
		`export default ${JSON.stringify(definitions)};`,
		`export const remoteList = ${JSON.stringify(remoteList)};`,
	].join('\n');

export const createRemotesModule = (
	remoteList: readonly RemoteListEntry[],
	resolveDefinitions: (command: Command) => Record<string, RemoteDefinition>,
): Plugin => {
	let resolvedRemotes: Record<string, RemoteDefinition> = {};

	return {
		name: 'frontweave:remotes',
		configResolved(config) {
			resolvedRemotes = resolveDefinitions(config.command);
		},
		resolveId(id) {
			return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
		},
		load(id) {
			return id === RESOLVED_ID ? moduleSource(resolvedRemotes, remoteList) : undefined;
		},
	};
};
