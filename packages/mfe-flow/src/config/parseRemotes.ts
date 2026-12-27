import { childPath, isRecord, type Issues } from './fields.js';
import { parseRemote } from './parseRemote.js';
import type { RemoteConfig } from './types.js';

const REMOTE_NAME = /^[a-z][a-z0-9-]*$/;

export const parseRemotes = (value: unknown, issues: Issues): Record<string, RemoteConfig> | undefined => {
	if (value === undefined) {
		issues.push('remotes is required: use {} when there is no remote');
		return undefined;
	}
	if (!isRecord(value)) {
		issues.push('remotes must be an object');
		return undefined;
	}
	const remotes: Record<string, RemoteConfig> = {};
	for (const [name, entry] of Object.entries(value)) {
		const where = childPath('remotes', name);
		if (!REMOTE_NAME.test(name)) {
			issues.push(`${where} is not a valid remote name: use lowercase letters, digits and dashes, starting with a letter`);
		}
		const remote = parseRemote(where, entry, issues);
		if (remote !== undefined) {
			remotes[name] = remote;
		}
	}
	return remotes;
};
