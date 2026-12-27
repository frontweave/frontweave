import { existsSync } from 'node:fs';
import { checkAngularStyles } from './rules/angularStyles.js';
import { checkExposedFiles } from './rules/exposedFiles.js';
import { checkInstalled } from './rules/installed.js';
import { checkPopups } from './rules/popups.js';
import { checkReactVersions } from './rules/reactVersions.js';
import { checkTailwindImports } from './rules/tailwindImports.js';
import { checkViteConfig } from './rules/viteConfig.js';
import type { Problem } from './problem.js';
import type { AppTarget, RemoteTarget, RuleContext, ShellTarget } from './targets.js';

const withFolder = (target: AppTarget, rules: () => Problem[]): Problem[] =>
	existsSync(target.directory)
		? rules()
		: [
				{
					level: 'error',
					app: target.name,
					message: `folder ${target.directory} does not exist`,
					fix: 'create the folder or correct its path in mfe.json',
				},
			];

export const checkShell = (target: ShellTarget, context: RuleContext): Problem[] =>
	withFolder(target, () => [...checkInstalled(target, context.installCommand), ...checkViteConfig(target)]);

export const checkRemote = (target: RemoteTarget, context: RuleContext): Problem[] =>
	withFolder(target, () => [
		...checkInstalled(target, context.installCommand),
		...checkViteConfig(target),
		...checkExposedFiles(target),
		...checkAngularStyles(target),
		...checkReactVersions(target, context),
		...checkTailwindImports(target),
		...checkPopups(target),
	]);
