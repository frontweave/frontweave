import type { RemoteApp } from '../app/types.js';
import type { Remotes } from '../runtime/index.js';

const isRemoteApp = (value: unknown): value is RemoteApp<object> =>
	typeof value === 'object' && value !== null && 'mount' in value && typeof value.mount === 'function';

export const loadRemoteApp = async (remotes: Remotes, remote: string, module: string): Promise<RemoteApp<object>> => {
	const loaded = await remotes.load<{ default?: unknown }>(remote, module);
	if (!isRemoteApp(loaded.default)) {
		throw new Error(`Remote ${remote}/${module} has no default export with a mount function`);
	}
	return loaded.default;
};
