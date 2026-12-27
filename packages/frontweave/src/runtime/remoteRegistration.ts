import type { ModuleFederation } from '@module-federation/runtime';
import type { RemoteDefinition } from './types.js';

let registrationCount = 0;

export const normalizeUrl = (url: string): string => url.replace(/\/+$/, '');

const createEntry = (url: string): string => {
	registrationCount += 1;
	const token = `${Date.now()}-${registrationCount}`;
	return `${normalizeUrl(url)}/mf-manifest.json?t=${token}`;
};

export const registerRemote = (
	instance: ModuleFederation,
	name: string,
	definition: RemoteDefinition,
	force: boolean,
): void => {
	instance.registerRemotes([{ name, entry: createEntry(definition.url), type: 'module' }], { force });
};
