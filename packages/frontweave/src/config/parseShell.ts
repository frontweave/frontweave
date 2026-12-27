import { readFields, readPort, readString, readUrl, type Issues } from './fields.js';
import type { AppConfig } from './types.js';

const SHELL_KEYS = ['path', 'port', 'url'] as const;

export const parseShell = (value: unknown, issues: Issues): AppConfig | undefined => {
	if (value === undefined) {
		issues.push('shell is required');
		return undefined;
	}
	const fields = readFields(value, 'shell', SHELL_KEYS, issues);
	if (fields === undefined) {
		return undefined;
	}
	const path = readString(fields, 'path', 'shell.path', issues);
	const port = readPort(fields, 'port', 'shell.port', issues);
	const url = readUrl(fields, 'url', 'shell.url', issues);
	if (fields.path === undefined) {
		issues.push('shell.path is required');
	}
	if (fields.port === undefined) {
		issues.push('shell.port is required');
	}
	if (path === undefined || port === undefined) {
		return undefined;
	}
	return { path, port, url };
};
