import { CONFIG_FILE } from './constants.js';
import { checkPorts } from './checkPorts.js';
import { readFields, readString, type Issues } from './fields.js';
import { parseRemotes } from './parseRemotes.js';
import { parseShell } from './parseShell.js';
import type { MfeConfig } from './types.js';

const ROOT_KEYS = ['shell', 'remotes', 'standalone'] as const;

const formatIssues = (issues: Issues): string => issues.map((issue) => `${CONFIG_FILE}: ${issue}`).join('\n');

const readConfig = (value: unknown, issues: Issues): MfeConfig | undefined => {
	const fields = readFields(value, '', ROOT_KEYS, issues);
	if (fields === undefined) {
		return undefined;
	}
	const shell = parseShell(fields.shell, issues);
	const remotes = parseRemotes(fields.remotes, issues);
	const standalone = readString(fields, 'standalone', 'standalone', issues);
	checkPorts(shell, remotes ?? {}, issues);
	if (shell === undefined || remotes === undefined) {
		return undefined;
	}
	return { shell, remotes, standalone };
};

export const parseConfig = (value: unknown): MfeConfig => {
	const issues: Issues = [];
	const config = readConfig(value, issues);
	if (config === undefined || issues.length > 0) {
		throw new Error(formatIssues(issues));
	}
	return config;
};
