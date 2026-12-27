import type { LoadedConfig } from '../../config/index.js';
import type { CliIo } from '../io.js';
import { localUrl } from '../remoteUrls.js';
import { shellDirectory } from '../workspace.js';
import { printAppStatus } from './remoteStatus.js';
import { selectLocalApps, type LocalApp } from './selectApps.js';
import { startApp } from './startApp.js';
import { superviseApps } from './supervise.js';
import { assertPortsFree } from './ports.js';
import { viteEntry } from './viteEntry.js';

const shellApp = (loaded: LoadedConfig): LocalApp => ({
	name: 'shell',
	directory: shellDirectory(loaded),
	port: loaded.config.shell.port,
});

export const runDev = async (names: readonly string[], io: CliIo, loaded: LoadedConfig): Promise<number> => {
	const remoteApps = selectLocalApps(loaded, names);
	const shell = shellApp(loaded);
	const apps = [shell, ...remoteApps];
	await assertPortsFree(apps);
	const plans = apps.map((app) => ({ app, entry: viteEntry(app.directory) }));
	await printAppStatus(loaded, shell, remoteApps, io);
	const env: NodeJS.ProcessEnv = { ...process.env, MFE_LOCAL: remoteApps.map(({ name }) => name).join(',') };
	const running = plans.map(({ app, entry }) => startApp(app, entry, env, io));
	return superviseApps(
		running,
		apps.map((app) => localUrl(app.port)),
		localUrl(loaded.config.shell.port),
		io,
	);
};
