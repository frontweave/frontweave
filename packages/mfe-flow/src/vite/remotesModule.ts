import type { Plugin } from 'vite';
import type { RemoteDefinition } from '../runtime/types.js';
import { resolveRemotes } from './resolveRemotes.js';
import type { HostRemote } from './types.js';

const VIRTUAL_ID = 'virtual:mfe-flow/remotes';
const RESOLVED_ID = `\0${VIRTUAL_ID}`;

export const createRemotesModule = (remotes: Record<string, HostRemote>, localRemotes: string[]): Plugin => {
	let resolvedRemotes: Record<string, RemoteDefinition> = {};

	return {
		name: 'mfe-flow:remotes',
		configResolved(config) {
			resolvedRemotes = resolveRemotes(remotes, config.command === 'serve' ? localRemotes : []);
		},
		resolveId(id) {
			return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
		},
		load(id) {
			return id === RESOLVED_ID ? `export default ${JSON.stringify(resolvedRemotes)};` : undefined;
		},
	};
};
