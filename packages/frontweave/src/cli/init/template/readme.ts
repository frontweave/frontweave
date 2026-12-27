import { execCommand } from '../../packageManager.js';
import type { WorkspaceInput } from './types.js';

export const renderReadme = (input: WorkspaceInput): string => {
	const exec = execCommand(input.packageManager);
	return [
		`# ${input.title}`,
		'',
		'A workspace of micro frontends built with frontweave.',
		'',
		'## Folders',
		'',
		'- `apps/shell`: the host application. It renders the navigation, the routes and the light and dark theme, and loads the remotes.',
		'- `packages/platform`: what the shell and the remotes share: the `Platform` type, the theme and the styles. Its `standalone` module starts an app on its own.',
		'- `mfe.json`: the port of the shell, the remotes and the standalone module.',
		'',
		'## Commands',
		'',
		'Run them from the workspace root.',
		'',
		`- \`${exec} mfe dev\`: start the shell and every remote that has a path.`,
		`- \`${exec} mfe dev orders\`: start the shell and the named remotes only.`,
		`- \`${exec} mfe add orders --vue\`: create a remote (\`--react\`, \`--vue\`, \`--svelte\` or \`--angular\`) and register it in \`mfe.json\`. Restart \`${exec} mfe dev\` afterwards.`,
		`- \`${exec} mfe check\`: check \`mfe.json\` and every app.`,
		'',
		'Before building the shell, set the `url` of each remote in `mfe.json` to its deployed address.',
		'',
		'## Sharing state',
		'',
		'To share a session, permissions or anything else between the shell and the remotes, add it to `Platform` in `packages/platform/src/types.ts`, provide it in `apps/shell/src/bootstrap.tsx` and in `packages/platform/src/standalone.ts`.',
		'',
	].join('\n');
};
