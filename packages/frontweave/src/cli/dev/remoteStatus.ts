import type { LoadedConfig } from '../../config/index.js';
import type { CliIo } from '../io.js';
import { fetchManifest } from '../manifest.js';
import { devUrlOf, localUrl } from '../remoteUrls.js';
import { listRemotes } from '../workspace.js';
import type { LocalApp } from './selectApps.js';

type AppStatus = { name: string; line: string; reachable: boolean };

const localStatus = ({ name, port }: LocalApp): AppStatus => ({
	name,
	line: `${name}  local  ${localUrl(port)}`,
	reachable: true,
});

const deployedStatus = async (name: string, url: string): Promise<AppStatus> => {
	const reachable = (await fetchManifest(url)) !== undefined;
	return { name, line: `${name}  deployed  ${url}  ${reachable ? 'ok' : 'unreachable'}`, reachable };
};

const unreachableHint = (localNames: readonly string[], unreachable: readonly string[]): string[] =>
	unreachable.length === 0
		? []
		: [`warning: unreachable: ${unreachable.join(', ')}. To run them locally: mfe dev ${[...localNames, ...unreachable].join(' ')}`];

export const printAppStatus = async (
	loaded: LoadedConfig,
	shell: LocalApp,
	localApps: readonly LocalApp[],
	io: CliIo,
): Promise<void> => {
	const remotes = await Promise.all(
		listRemotes(loaded).map(({ name, remote }) => {
			const local = localApps.find((app) => app.name === name);
			return local === undefined ? deployedStatus(name, devUrlOf(name, remote)) : localStatus(local);
		}),
	);
	const unreachable = remotes.filter(({ reachable }) => !reachable).map(({ name }) => name);
	const localNames = localApps.map(({ name }) => name);
	for (const line of [localStatus(shell), ...remotes].map((status) => status.line)) {
		io.log(line);
	}
	for (const line of unreachableHint(localNames, unreachable)) {
		io.log(line);
	}
};
