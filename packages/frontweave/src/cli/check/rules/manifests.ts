import { remoteUrlVariable, type AppConfig } from '../../../config/index.js';
import { expectedExposeNames } from '../exposes.js';
import { fetchManifest } from '../../manifest.js';
import { localUrl, remoteEnvUrl } from '../../remoteUrls.js';
import type { ListedRemote } from '../../workspace.js';
import type { Problem } from '../problem.js';

const missingExposesProblem = (name: string, missing: readonly string[]): Problem => ({
	level: 'warning',
	app: name,
	message: `the manifest does not expose ${missing.join(', ')}`,
	fix: `rebuild and deploy ${name} with exposes matching mfe.json`,
});

const missingCorsProblem = (name: string, url: string): Problem => ({
	level: 'warning',
	app: name,
	message: `the manifest at ${url} has no access-control-allow-origin header`,
	fix: `serve ${name} with CORS enabled for the shell origin`,
});

const checkRemoteManifest = async ({ name, remote }: ListedRemote, shellOrigin: string): Promise<Problem[]> => {
	const url = remoteEnvUrl(name) ?? remote.url;
	if (url === undefined) {
		return [];
	}
	const manifest = await fetchManifest(url, shellOrigin);
	if (manifest === undefined) {
		return [
			{
				level: 'warning',
				app: name,
				message: `no manifest answers at ${url}/mf-manifest.json`,
				fix: `deploy ${name} at ${url}, or set ${remoteUrlVariable(name)} to where it runs`,
			},
		];
	}
	const missing = expectedExposeNames(remote).filter((key) => !manifest.exposes.includes(key));
	const exposesProblems: Problem[] = missing.length === 0 ? [] : [missingExposesProblem(name, missing)];
	const corsProblems: Problem[] = manifest.allowsOrigin ? [] : [missingCorsProblem(name, url)];
	return [...exposesProblems, ...corsProblems];
};

export const checkManifests = async (remotes: readonly ListedRemote[], shell: AppConfig): Promise<Problem[]> =>
	(await Promise.all(remotes.map((remote) => checkRemoteManifest(remote, new URL(shell.url ?? localUrl(shell.port)).origin)))).flat();
