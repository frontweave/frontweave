import type { GeneratedFile } from '../../add/template/types.js';
import { renderJson } from '../../json.js';
import { SHELL_PORT } from '../constants.js';
import { renderReadme } from './readme.js';
import type { WorkspaceInput } from './types.js';
import { workspaceVersions } from './versions.js';

const WORKSPACE_GLOBS = ['apps/*', 'packages/*'];

const GITIGNORE = 'node_modules\ndist\n.__mf__temp\n*.local\n';

const renderRootPackage = (input: WorkspaceInput): string =>
	renderJson({
		name: input.name,
		version: '0.0.0',
		private: true,
		type: 'module',
		...(input.packageManager === 'pnpm' ? {} : { workspaces: WORKSPACE_GLOBS }),
		scripts: { dev: 'mfe dev', check: 'mfe check' },
		devDependencies: workspaceVersions(input, ['frontweave']),
	});

const renderPnpmWorkspace = (): string => ['packages:', ...WORKSPACE_GLOBS.map((glob) => `  - '${glob}'`), ''].join('\n');

const renderMfeConfig = (input: WorkspaceInput): string =>
	renderJson({
		shell: { path: 'apps/shell', port: SHELL_PORT },
		remotes: {},
		standalone: `@${input.name}/platform/standalone`,
	});

export const rootFiles = (input: WorkspaceInput): GeneratedFile[] => [
	{ path: 'package.json', content: renderRootPackage(input) },
	...(input.packageManager === 'pnpm' ? [{ path: 'pnpm-workspace.yaml', content: renderPnpmWorkspace() }] : []),
	{ path: 'mfe.json', content: renderMfeConfig(input) },
	{ path: '.gitignore', content: GITIGNORE },
	{ path: 'README.md', content: renderReadme(input) },
];
