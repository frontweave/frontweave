import type { Plugin } from 'vite';
import { resolveDedupe } from './dependencyDefaults.js';
import { previewPortOf } from './localUrl.js';

export type AppSettingsSource = { port?: number; url?: string };

type PortOptions = { port?: number; strictPort?: boolean };

const withPort = (user: PortOptions | undefined, port: number | undefined): PortOptions | undefined =>
	port === undefined ? undefined : { port: user?.port ?? port, strictPort: user?.strictPort ?? true };

export const createAppSettingsPlugin = (
	app: AppSettingsSource,
	dependencies: Readonly<Record<string, string>>,
): Plugin => {
	const dedupe = resolveDedupe(dependencies);
	const previewPort = previewPortOf(app.url);
	return {
		name: 'frontweave:app-settings',
		config(config) {
			return {
				server: withPort(config.server, app.port),
				preview: withPort(config.preview, previewPort),
				resolve: { dedupe },
			};
		},
	};
};
