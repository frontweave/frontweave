import { MAX_PORT } from './constants.js';

export type Issues = string[];

export type Fields = Record<string, unknown>;

export const isRecord = (value: unknown): value is Fields =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

export const childPath = (parent: string, key: string): string => (parent === '' ? key : `${parent}.${key}`);

const describe = (path: string): string => (path === '' ? 'configuration' : path);

export const readFields = (value: unknown, path: string, allowed: readonly string[], issues: Issues): Fields | undefined => {
	if (!isRecord(value)) {
		issues.push(`${describe(path)} must be an object`);
		return undefined;
	}
	for (const key of Object.keys(value)) {
		if (!allowed.includes(key)) {
			issues.push(`${describe(path)} has unknown key "${key}"`);
		}
	}
	return value;
};

export const readString = (fields: Fields, key: string, path: string, issues: Issues): string | undefined => {
	const value = fields[key];
	if (value === undefined) {
		return undefined;
	}
	if (typeof value === 'string' && value.trim() !== '') {
		return value;
	}
	issues.push(`${path} must be a non-empty string`);
	return undefined;
};

export const readPort = (fields: Fields, key: string, path: string, issues: Issues): number | undefined => {
	const value = fields[key];
	if (value === undefined) {
		return undefined;
	}
	if (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= MAX_PORT) {
		return value;
	}
	issues.push(`${path} must be an integer from 1 to ${MAX_PORT}`);
	return undefined;
};

const isHttpUrl = (value: string): boolean =>
	URL.canParse(value) && ['http:', 'https:'].includes(new URL(value).protocol);

export const readUrl = (fields: Fields, key: string, path: string, issues: Issues): string | undefined => {
	const value = readString(fields, key, path, issues);
	if (value === undefined) {
		return undefined;
	}
	if (isHttpUrl(value)) {
		return value;
	}
	issues.push(`${path} must be an http or https url, got "${value}"`);
	return undefined;
};

const toStringRecord = (value: Fields): Record<string, string> | undefined => {
	const result: Record<string, string> = {};
	for (const [key, item] of Object.entries(value)) {
		if (typeof item !== 'string' || item === '') {
			return undefined;
		}
		result[key] = item;
	}
	return result;
};

export const readExposes = (fields: Fields, path: string, issues: Issues): Record<string, string> | undefined => {
	const value = fields.exposes;
	if (value === undefined) {
		return undefined;
	}
	const exposes = isRecord(value) ? toStringRecord(value) : undefined;
	if (exposes === undefined) {
		issues.push(`${path} must map each exposed name to a file path`);
	}
	return exposes;
};
