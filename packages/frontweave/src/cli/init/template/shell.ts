import { renderBundlerTsconfig, renderIndexHtml } from '../../add/template/common.js';
import type { GeneratedFile } from '../../add/template/types.js';
import { TYPESCRIPT_6 } from '../../add/versions.js';
import { renderJson } from '../../json.js';
import { shellComponentFiles } from './shellComponents.js';
import { shellSourceFiles } from './shellSources.js';
import { shellPackage, platformPackage } from './names.js';
import type { WorkspaceInput } from './types.js';
import { internalVersion, workspaceVersions } from './versions.js';

const renderShellPackage = (input: WorkspaceInput): string =>
	renderJson({
		name: shellPackage(input.name),
		version: '0.0.0',
		private: true,
		type: 'module',
		scripts: { dev: 'vite', build: 'vite build', preview: 'vite preview', 'type-check': 'tsc -p tsconfig.json' },
		dependencies: {
			[platformPackage(input.name)]: internalVersion(input.packageManager),
			...workspaceVersions(input, ['frontweave', 'react', 'react-dom', 'react-router']),
		},
		devDependencies: {
			...workspaceVersions(input, ['@types/react', '@types/react-dom', '@vitejs/plugin-react', 'vite']),
			...TYPESCRIPT_6,
		},
	});

const VITE_CONFIG = `import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { mfeHost } from 'frontweave/vite';

export default defineConfig({
	plugins: [react(), mfeHost()],
});
`;

export const shellFiles = (input: WorkspaceInput): GeneratedFile[] => [
	{ path: 'apps/shell/package.json', content: renderShellPackage(input) },
	{
		path: 'apps/shell/tsconfig.json',
		content: renderBundlerTsconfig({ jsx: 'react-jsx', resolveJsonModule: true }),
	},
	{ path: 'apps/shell/vite.config.ts', content: VITE_CONFIG },
	{ path: 'apps/shell/index.html', content: renderIndexHtml(input.title, 'tsx') },
	...shellSourceFiles(input),
	...shellComponentFiles(input),
];
