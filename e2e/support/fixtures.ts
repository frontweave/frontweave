import { test as base } from '@playwright/test';
import { startDevServer } from './dev-server.js';
import { createStaticServer } from './static-server.js';
import type { StaticServer } from './static-server.js';
import type { AppName } from './apps.js';

type Servers = {
	create(port: number, root: string): StaticServer;
	serve(port: number, root: string): Promise<StaticServer>;
	dev(app: AppName, readyUrl: string, environment?: NodeJS.ProcessEnv): Promise<void>;
};

export const test = base.extend<{ servers: Servers }>({
	servers: async ({}, use) => {
		const running: { stop(): Promise<void> }[] = [];
		const create = (port: number, root: string) => {
			const server = createStaticServer(port, root);
			running.push(server);
			return server;
		};
		try {
			await use({
				create,
				serve: async (port, root) => {
					const server = create(port, root);
					await server.start();
					return server;
				},
				dev: async (app, readyUrl, environment) => {
					running.push(await startDevServer(app, readyUrl, environment));
				},
			});
		} finally {
			await Promise.all(running.map((server) => server.stop()));
		}
	},
});

export { expect } from '@playwright/test';
