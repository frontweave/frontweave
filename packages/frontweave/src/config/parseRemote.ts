import { childPath, readExposes, readFields, readPort, readString, readUrl, type Fields, type Issues } from './fields.js';
import type { RemoteConfig } from './types.js';

const REMOTE_KEYS = ['path', 'port', 'url', 'title', 'exposes'] as const;

const checkLocation = (fields: Fields, where: string, issues: Issues): void => {
	if ((fields.path === undefined) !== (fields.port === undefined)) {
		issues.push(`${where} must set "path" and "port" together`);
	}
	if (fields.path === undefined && fields.url === undefined) {
		issues.push(`${where} needs a "path" or a "url"`);
	}
};

export const parseRemote = (where: string, value: unknown, issues: Issues): RemoteConfig | undefined => {
	const fields = readFields(value, where, REMOTE_KEYS, issues);
	if (fields === undefined) {
		return undefined;
	}
	checkLocation(fields, where, issues);
	return {
		path: readString(fields, 'path', childPath(where, 'path'), issues),
		port: readPort(fields, 'port', childPath(where, 'port'), issues),
		url: readUrl(fields, 'url', childPath(where, 'url'), issues),
		title: readString(fields, 'title', childPath(where, 'title'), issues),
		exposes: readExposes(fields, childPath(where, 'exposes'), issues),
	};
};
