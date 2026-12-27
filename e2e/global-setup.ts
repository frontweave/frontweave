import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { appDirectory, appEnvironment, distDirectory, viteBinary } from './support/apps.js';
import type { AppName } from './support/apps.js';

const run = promisify(execFile);

const buildApp = async (app: AppName, outDir: string, release: string) => {
	await run(process.execPath, [viteBinary(app), 'build', '--outDir', outDir, '--emptyOutDir'], {
		cwd: appDirectory(app),
		env: appEnvironment({ VITE_RELEASE: release }),
		maxBuffer: 16 * 1024 * 1024,
		timeout: 240_000,
	});
};

const buildCatalogReleases = async () => {
	await buildApp('catalog', distDirectory('catalog-v1'), 'v1');
	await buildApp('catalog', distDirectory('catalog-v2'), 'v2');
};

const buildMultiApps = () =>
	Promise.all([
		buildApp('shell', distDirectory('shell'), 'v1'),
		buildApp('orders-vue', distDirectory('orders'), 'v1'),
		buildApp('stock-svelte', distDirectory('stock'), 'v1'),
		buildApp('billing-angular', distDirectory('billing'), 'v1'),
		buildApp('team-react', distDirectory('team'), 'v1'),
	]);

export default async function globalSetup() {
	await Promise.all([
		buildCatalogReleases(),
		buildApp('cart', distDirectory('cart-v1'), 'v1'),
		buildApp('host', distDirectory('host'), 'v1'),
		buildMultiApps(),
	]);
}
