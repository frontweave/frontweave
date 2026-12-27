import { readFileSync } from 'node:fs';
import { CliError, errorMessage } from './errors.js';

export type JsonObject = Record<string, unknown>;

export const isJsonObject = (value: unknown): value is JsonObject =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

export const readJsonObject = (file: string): JsonObject => {
	let parsed: unknown;
	try {
		parsed = JSON.parse(readFileSync(file, 'utf8'));
	} catch (error) {
		throw new CliError(`${file} is not readable JSON: ${errorMessage(error)}`);
	}
	if (!isJsonObject(parsed)) {
		throw new CliError(`${file} must contain a JSON object`);
	}
	return parsed;
};

export const stringField = (object: JsonObject, key: string): string | undefined => {
	const value = object[key];
	return typeof value === 'string' ? value : undefined;
};

export const renderJson = (value: unknown): string => `${JSON.stringify(value, null, '\t')}\n`;
