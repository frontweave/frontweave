import type { Plugin, ServerOptions } from 'vite';

const resolveServerOrigin = (server: ServerOptions | undefined): string => {
	if (server?.origin) {
		return server.origin;
	}
	if (server?.port === undefined) {
		throw new Error('mfeRemote: set server.port or server.origin to serve the remote');
	}
	return `http://localhost:${server.port}`;
};

export const createRemoteConfigPlugin = (): Plugin => ({
	name: 'frontweave:remote-config',
	config(config, env) {
		if (env.command === 'build') {
			return { base: config.base ?? './' };
		}
		return { server: { strictPort: config.server?.strictPort ?? true, origin: resolveServerOrigin(config.server) } };
	},
});
