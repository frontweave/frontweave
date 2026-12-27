import { renderJson } from '../../json.js';
import type { GeneratedFile, TemplateInput } from './types.js';

const BUNDLER_COMPILER_OPTIONS = {
	target: 'ES2022',
	lib: ['ES2022', 'DOM', 'DOM.Iterable'],
	module: 'ESNext',
	moduleResolution: 'Bundler',
	strict: true,
	noUncheckedIndexedAccess: true,
	noImplicitOverride: true,
	verbatimModuleSyntax: true,
	skipLibCheck: true,
	noEmit: true,
	types: ['vite/client'],
};

export const renderBundlerTsconfig = (
	compilerOptions: Record<string, unknown>,
	include: readonly string[] = ['src', 'vite.config.ts'],
): string =>
	renderJson({
		compilerOptions: { ...BUNDLER_COMPILER_OPTIONS, ...compilerOptions },
		include,
	});

const escapeHtml = (value: string): string =>
	value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const renderIndexHtml = (title: string, extension: string): string => `<!doctype html>
<html lang="en">
	<head>
		<meta charset="UTF-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1.0" />
		<title>${escapeHtml(title)}</title>
	</head>
	<body>
		<div id="root"></div>
		<script type="module" src="/src/main.${extension}"></script>
	</body>
</html>
`;

const renderBootstrap = (standalone: string | undefined): string => `import { mountStandalone } from '${standalone ?? 'frontweave/app'}';
import App from './App';

mountStandalone(App);
`;

export const renderTitleModule = (title: string): string => `export const title = ${JSON.stringify(title)};\n`;

export const entryFiles = (input: TemplateInput, extension: 'ts' | 'tsx'): GeneratedFile[] => [
	{ path: 'index.html', content: renderIndexHtml(input.title, extension) },
	{ path: `src/main.${extension}`, content: "import('./bootstrap');\n" },
	{ path: `src/bootstrap.${extension}`, content: renderBootstrap(input.standalone) },
	{ path: 'src/title.ts', content: renderTitleModule(input.title) },
];
