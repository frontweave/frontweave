import { remoteUrlVariable, type RemoteConfig } from '../config/index.js';
import { CliError } from './errors.js';

export const localUrl = (port: number): string => `http://localhost:${port}`;

export const remoteEnvUrl = (name: string): string | undefined => {
	const value = process.env[remoteUrlVariable(name)];
	return value === undefined || value === '' ? undefined : value;
};

export const devUrlOf = (name: string, remote: RemoteConfig): string => {
	const url = remoteEnvUrl(name) ?? remote.url ?? (remote.port === undefined ? undefined : localUrl(remote.port));
	if (url === undefined) {
		throw new CliError(`Remote "${name}" needs a url or a path in mfe.json`);
	}
	return url;
};
