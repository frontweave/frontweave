import { isJsonObject, stringField, type JsonObject } from './json.js';

const MANIFEST_TIMEOUT_MS = 2000;

export type RemoteManifest = { exposes: string[]; allowsOrigin: boolean };

const exposeKeys = (entry: unknown): string[] => {
	if (!isJsonObject(entry)) {
		return [];
	}
	const path = stringField(entry, 'path');
	const name = stringField(entry, 'name');
	return [path, name === undefined ? undefined : `./${name}`].filter((key): key is string => key !== undefined);
};

const readExposeKeys = (manifest: JsonObject): string[] => {
	const exposes = manifest.exposes;
	return Array.isArray(exposes) ? exposes.flatMap((entry: unknown) => exposeKeys(entry)) : [];
};

export const fetchManifest = async (baseUrl: string, origin?: string): Promise<RemoteManifest | undefined> => {
	try {
		const response = await fetch(`${baseUrl.replace(/\/$/, '')}/mf-manifest.json`, {
			headers: origin === undefined ? {} : { origin },
			signal: AbortSignal.timeout(MANIFEST_TIMEOUT_MS),
		});
		if (!response.ok) {
			return undefined;
		}
		const body: unknown = JSON.parse(await response.text());
		return {
			exposes: readExposeKeys(isJsonObject(body) ? body : {}),
			allowsOrigin: response.headers.get('access-control-allow-origin') !== null,
		};
	} catch {
		return undefined;
	}
};
