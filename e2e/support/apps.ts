import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const e2eDirectory = fileURLToPath(new URL('..', import.meta.url));

export type AppName =
	| 'host'
	| 'catalog'
	| 'cart'
	| 'shell'
	| 'orders-vue'
	| 'stock-svelte'
	| 'billing-angular'
	| 'team-react';

export const appDirectory = (app: AppName) => join(e2eDirectory, '..', 'examples', app);

export type BuildName = 'host' | 'catalog-v1' | 'catalog-v2' | 'cart-v1' | 'shell' | 'orders' | 'stock' | 'billing' | 'team';

export const distDirectory = (build: BuildName) =>
	join(e2eDirectory, `dist-${build}`);

export const viteBinary = (app: AppName) => {
	const require = createRequire(join(appDirectory(app), 'package.json'));
	return join(dirname(require.resolve('vite/package.json')), 'bin', 'vite.js');
};

export const appEnvironment = (overrides: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv => {
	const environment = { ...process.env };
	for (const name of [
		'MFE_LOCAL',
		'CATALOG_URL',
		'CART_URL',
		'MFE_ORDERS_URL',
		'MFE_STOCK_URL',
		'MFE_BILLING_URL',
		'MFE_TEAM_URL',
		'VITE_RELEASE',
		'NODE_ENV',
	]) {
		delete environment[name];
	}
	return { ...environment, ...overrides };
};
