import type { LoadedConfig } from '../../config/index.js';
import type { CliIo } from '../io.js';
import { detectPackageManager } from '../packageManager.js';
import { listRemotes } from '../workspace.js';
import { checkRemote, checkShell } from './checkTargets.js';
import { formatProblem, type Problem } from './problem.js';
import { checkDeployedUrl } from './rules/deployedUrl.js';
import { checkManifests } from './rules/manifests.js';
import { checkTailwindPrefixes } from './rules/tailwindPrefixes.js';
import { remoteTargets, shellTarget, type RuleContext } from './targets.js';

const printReport = (apps: readonly string[], problems: readonly Problem[], io: CliIo): void => {
	for (const app of apps) {
		const own = problems.filter((problem) => problem.app === app);
		if (own.length === 0) {
			io.log(`ok ${app}`);
		}
		for (const problem of own) {
			for (const line of formatProblem(problem)) {
				io.log(line);
			}
		}
	}
};

export const runCheck = async (offline: boolean, io: CliIo, loaded: LoadedConfig): Promise<number> => {
	const shell = shellTarget(loaded);
	const remotes = remoteTargets(loaded);
	const context: RuleContext = { shell, installCommand: `${detectPackageManager(loaded.root)} install` };
	const listed = listRemotes(loaded);
	const problems: Problem[] = [
		...checkShell(shell, context),
		...remotes.flatMap((target) => checkRemote(target, context)),
		...checkTailwindPrefixes(remotes),
		...listed.flatMap(checkDeployedUrl),
		...(offline ? [] : await checkManifests(listed, loaded.config.shell)),
	];
	printReport([shell.name, ...listed.map(({ name }) => name)], problems, io);
	return problems.some(({ level }) => level === 'error') ? 1 : 0;
};
