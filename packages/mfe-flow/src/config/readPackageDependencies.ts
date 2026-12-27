import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isRecord } from './fields.js';

type StringRecord = Record<string, string>;

const readManifest = (file: string): Record<string, unknown> => {
	const text = readFileSync(file, 'utf8');
	const value: unknown = JSON.parse(text);
	if (!isRecord(value)) {
		throw new Error(`${file} must contain a JSON object`);
	}
	return value;
};

const toStringRecord = (value: unknown): StringRecord => {
	if (!isRecord(value)) {
		return {};
	}
	const result: StringRecord = {};
	for (const [name, version] of Object.entries(value)) {
		if (typeof version === 'string') {
			result[name] = version;
		}
	}
	return result;
};

export const readPackageDependencies = (directory: string): StringRecord => {
	const manifest = readManifest(join(directory, 'package.json'));
	return { ...toStringRecord(manifest.dependencies), ...toStringRecord(manifest.devDependencies) };
};
