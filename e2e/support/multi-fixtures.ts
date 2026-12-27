import { distDirectory } from './apps.js';
import { expect, test as base } from './fixtures.js';
import { createStaticServer } from './static-server.js';

type TestFixtures = { browserErrors: string[] };
type WorkerFixtures = { deployed: void };

export const test = base.extend<TestFixtures, WorkerFixtures>({
	deployed: [
		async ({}, use) => {
			const servers = [
				createStaticServer(5280, distDirectory('shell'), { spaFallback: true }),
				createStaticServer(5281, distDirectory('orders')),
				createStaticServer(5282, distDirectory('stock')),
				createStaticServer(5283, distDirectory('billing')),
				createStaticServer(5284, distDirectory('team')),
			];
			try {
				await Promise.all(servers.map((server) => server.start()));
				await use();
			} finally {
				await Promise.all(servers.map((server) => server.stop()));
			}
		},
		{ scope: 'worker' },
	],
	browserErrors: [
		async ({ page }, use) => {
			const errors: string[] = [];
			page.on('console', (message) => {
				if (message.type() === 'error') {
					errors.push(`console: ${message.text()} ${message.location().url}`);
				}
			});
			page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
			await use(errors);
		},
		{ auto: true },
	],
});

export { expect };
