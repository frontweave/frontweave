import { renderBundlerTsconfig } from '../../add/template/common.js';
import type { GeneratedFile } from '../../add/template/types.js';
import { TYPESCRIPT_6 } from '../../add/versions.js';
import { renderJson } from '../../json.js';
import { platformStyleFiles } from './platformStyles.js';
import { platformSourceFiles } from './platformSources.js';
import { platformPackage } from './names.js';
import type { WorkspaceInput } from './types.js';
import { workspaceVersions } from './versions.js';

const renderPlatformPackage = (input: WorkspaceInput): string =>
	renderJson({
		name: platformPackage(input.name),
		version: '0.0.0',
		private: true,
		type: 'module',
		exports: {
			'.': './src/index.ts',
			'./standalone': './src/standalone.ts',
			'./styles.css': './src/styles.css',
		},
		scripts: { 'type-check': 'tsc -p tsconfig.json' },
		dependencies: workspaceVersions(input, ['frontweave']),
		devDependencies: { ...TYPESCRIPT_6 },
	});

export const platformFiles = (input: WorkspaceInput): GeneratedFile[] => [
	{ path: 'packages/platform/package.json', content: renderPlatformPackage(input) },
	{
		path: 'packages/platform/tsconfig.json',
		content: renderBundlerTsconfig({ resolveJsonModule: true, types: [] }, ['src']),
	},
	...platformSourceFiles(input),
	...platformStyleFiles(),
];
