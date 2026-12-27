import { existsSync } from 'node:fs';
import { cp, mkdir, readdir, readFile, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transformWithOxc } from 'vite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolveVersion } from '../src/cli/add/versions.js';
import { runCli } from './support/cli.js';
import { createWorkspace, installed, removeWorkspaces, snapshot, writeFiles, type Files } from './support/workspace.js';

const packageRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const frontweaveSpec = `file:${packageRoot}`;

type Manifest = {
	name?: string;
	exports?: Record<string, string>;
	scripts?: Record<string, string>;
	dependencies?: Record<string, string>;
	devDependencies?: Record<string, string>;
};

type Tsconfig = { compilerOptions: Record<string, unknown>; include: string[] };

const managers = [
	{ manager: 'pnpm', agent: 'pnpm/10.4.0 npm/? node/v22.0.0', exec: 'pnpm exec', platform: 'workspace:*' },
	{ manager: 'npm', agent: 'npm/11.0.0 node/v22.0.0', exec: 'npx', platform: '*' },
	{ manager: 'yarn', agent: 'yarn/4.6.0 npm/? node/v22.0.0', exec: 'yarn', platform: '*' },
	{ manager: 'bun', agent: 'bun/1.2.0 npm/? node/v22.0.0', exec: 'bunx', platform: '*' },
];

const pnpmAgent = 'pnpm/10.4.0 npm/? node/v22.0.0';

const commonFiles = [
	'package.json',
	'mfe.json',
	'.gitignore',
	'README.md',
	...['package.json', 'tsconfig.json', 'vite.config.ts', 'index.html'].map((file) => `apps/shell/${file}`),
	...[
		'main.tsx',
		'bootstrap.tsx',
		'frontweave.d.ts',
		'remotes.ts',
		'title.ts',
		'App.tsx',
		'App.module.css',
		'AppRoutes.tsx',
		'MainNavigation.tsx',
		'ThemeButton.tsx',
		'HomePage.tsx',
		'RemoteFailure.tsx',
	].map((file) => `apps/shell/src/${file}`),
	'packages/platform/package.json',
	'packages/platform/tsconfig.json',
	...['types.ts', 'theme.ts', 'index.ts', 'standalone.ts', 'styles.css', 'css.d.ts'].map(
		(file) => `packages/platform/src/${file}`,
	),
];

const read = (root: string, path: string) => readFile(join(root, path), 'utf8');

const readJson = async <Value>(root: string, path: string): Promise<Value> => JSON.parse(await read(root, path)) as Value;

const manifest = (root: string, path: string) => readJson<Manifest>(root, `${path}/package.json`);

const filesOf = async (root: string): Promise<string[]> => {
	const entries = await readdir(root, { recursive: true });
	const kinds = await Promise.all(entries.map(async (path) => ({ path, isFile: (await stat(join(root, path))).isFile() })));
	return kinds.filter(({ isFile }) => isFile).map(({ path }) => path.replaceAll('\\', '/'));
};

const init = async (argv: string[] = [], userAgent?: string, folder = 'My App') => {
	const parent = await createWorkspace();
	const root = join(parent, folder);
	await mkdir(root, { recursive: true });
	const result = await runCli(['init', ...argv], root, userAgent);
	return { root, parent, ...result };
};

const initialised = async (userAgent?: string) => {
	const result = await init([], userAgent);
	expect(result.code, result.output).toBe(0);
	return result;
};

const nextSteps = (lines: string[]) => lines.slice(lines.indexOf('Next steps:')).filter((line) => line !== '');

const installEverything = async (root: string, apps: string[]) => {
	const files: Files[] = await Promise.all(
		apps.map(async (app) => {
			const value = await manifest(root, app);
			const dependencies = Object.entries({ ...value.dependencies, ...value.devDependencies });
			return Object.assign(
				{},
				...dependencies.map(([name, version]) => installed(app, name, /^[0-9]/.test(version) ? version : '0.0.0')),
			) as Files;
		}),
	);
	await writeFiles(root, Object.assign({}, ...files) as Files);
};

afterEach(async () => {
	vi.unstubAllGlobals();
	await removeWorkspaces();
});

describe.each(managers)('mfe init with $manager', ({ manager, agent, exec, platform }) => {
	const expected = manager === 'pnpm' ? [...commonFiles, 'pnpm-workspace.yaml'] : commonFiles;

	it('creates exactly the workspace files and reports each of them', async () => {
		const { root, lines } = await initialised(agent);

		expect((await filesOf(root)).sort()).toEqual([...expected].sort());
		const reported = lines.filter((line) => line.startsWith('created ')).map((line) => line.slice('created '.length));
		expect(reported.sort()).toEqual([...expected].sort());
		expect(lines[expected.length]).toBe('');
		expect(lines[expected.length + 1]).toBe('Next steps:');
	});

	it('gives the next steps for the current folder without cd', async () => {
		const { lines } = await initialised(agent);

		expect(nextSteps(lines)).toEqual([
			'Next steps:',
			`  ${manager} install`,
			`  ${exec} mfe dev`,
			'  open http://localhost:4100',
			`  ${exec} mfe add orders --vue`,
		]);
	});

	it('writes the root package.json and the workspace globs', async () => {
		const { root } = await initialised(agent);

		expect(await readJson(root, 'package.json')).toEqual({
			name: 'my-app',
			version: '0.0.0',
			private: true,
			type: 'module',
			scripts: { dev: 'mfe dev', check: 'mfe check' },
			devDependencies: { frontweave: frontweaveSpec },
			...(manager === 'pnpm' ? {} : { workspaces: ['apps/*', 'packages/*'] }),
		});
		if (manager === 'pnpm') {
			const yaml = await read(root, 'pnpm-workspace.yaml');
			expect(yaml).toMatch(/^packages:/m);
			expect(yaml).toContain('apps/*');
			expect(yaml).toContain('packages/*');
		}
	});

	it('depends on the platform package with the spec of the package manager', async () => {
		const { root } = await initialised(agent);

		expect((await manifest(root, 'apps/shell')).dependencies?.['@my-app/platform']).toBe(platform);
	});

	it('shows the command to create the first remote in the home page and the README', async () => {
		const { root } = await initialised(agent);

		expect(await read(root, 'apps/shell/src/HomePage.tsx')).toContain(`${exec} mfe add orders --vue`);
		const readme = await read(root, 'README.md');
		for (const command of ['dev', 'dev orders', 'add', 'check']) {
			expect(readme).toContain(`${exec} mfe ${command}`);
		}
	});

	it.each(['react', 'vue', 'svelte', 'angular'])('accepts a first %s remote', async (framework) => {
		const { root } = await initialised(agent);

		const { code, output } = await runCli(['add', 'orders', `--${framework}`], root);

		expect(code, output).toBe(0);
		const config = await readJson<{ remotes: Record<string, object> }>(root, 'mfe.json');
		expect(config.remotes['orders']).toMatchObject({ path: 'apps/orders', port: 4101 });
		const extension = framework === 'react' ? 'tsx' : 'ts';
		expect(await read(root, `apps/orders/src/bootstrap.${extension}`)).toContain("'@my-app/platform/standalone'");
		const remote = await manifest(root, 'apps/orders');
		expect({ ...remote.dependencies, ...remote.devDependencies }).toMatchObject({
			'@my-app/platform': platform,
			frontweave: frontweaveSpec,
			typescript: '6.0.3',
		});
		for (const app of ['apps/shell', 'packages/platform']) {
			expect((await manifest(root, app)).devDependencies?.['typescript']).toBe('6.0.3');
		}
		await installEverything(root, ['apps/shell', 'apps/orders']);
		const check = await runCli(['check', '--offline'], root);
		expect(check.lines).toContain('ok shell');
		expect(check.lines.filter((line) => line.startsWith('error '))).toEqual([]);
		expect(check.code, check.output).toBe(0);
	});
});

describe('mfe init package manager detection', () => {
	it.each([
		['absent', undefined],
		['unknown', 'deno/2.0.0'],
	])('uses npm when the user agent is %s', async (_, agent) => {
		const { root, lines } = await initialised(agent);

		expect(lines).toContain('  npm install');
		expect(lines).toContain('  npx mfe dev');
		expect(existsSync(join(root, 'pnpm-workspace.yaml'))).toBe(false);
	});
});

describe('mfe init folder', () => {
	it.each([[[]], [['.']], [['./']]])('initialises the current folder for %j and prints no cd', async (argv) => {
		const { root, code, lines } = await init(argv);

		expect(code).toBe(0);
		expect(existsSync(join(root, 'mfe.json'))).toBe(true);
		expect(lines.filter((line) => line.startsWith('  cd '))).toEqual([]);
	});

	it('creates the missing folder and starts the next steps with cd', async () => {
		const parent = await createWorkspace();

		const { code, lines } = await runCli(['init', 'sites/shop'], parent);

		expect(code).toBe(0);
		expect(existsSync(join(parent, 'sites/shop/mfe.json'))).toBe(true);
		expect(existsSync(join(parent, 'mfe.json'))).toBe(false);
		expect(lines).toContain('created mfe.json');
		expect(lines).toContain('created apps/shell/src/App.tsx');
		expect(nextSteps(lines).slice(0, 3)).toEqual(['Next steps:', '  cd sites/shop', '  npm install']);
	});
	it.each([
		['My Shop', "  cd 'My Shop'"],
		["l'atelier", "  cd 'l'\\''atelier'"],
	])('quotes the folder %s in the cd command', async (folder, expected) => {
		const root = await createWorkspace();
		const { lines } = await runCli(['init', folder], root);

		expect(lines).toContain(expected);
	});


	it('accepts a folder that contains only .git and leaves it untouched', async () => {
		const root = await createWorkspace({ 'site/.git/HEAD': 'ref: refs/heads/main\n' });

		const { code, output } = await runCli(['init', 'site'], root);

		expect(code, output).toBe(0);
		expect(existsSync(join(root, 'site/mfe.json'))).toBe(true);
		expect(await read(root, 'site/.git/HEAD')).toBe('ref: refs/heads/main\n');
	});
});

describe('mfe init names and titles', () => {
	it.each([
		['My App', 'my-app', 'My app'],
		['shop', 'shop', 'Shop'],
		['--Acme__Portal.v2--', 'acme-portal-v2', 'Acme portal v2'],
		['Café 2024', 'caf-2024', 'Caf 2024'],
	])('names the folder %s %s and titles it %s', async (folder, name, title) => {
		const { root, code, output } = await init([], undefined, folder);

		expect(code, output).toBe(0);
		expect((await manifest(root, '.')).name).toBe(name);
		expect((await manifest(root, 'apps/shell')).name).toBe(`@${name}/shell`);
		expect((await manifest(root, 'packages/platform')).name).toBe(`@${name}/platform`);
		expect(await readJson(root, 'mfe.json')).toMatchObject({ standalone: `@${name}/platform/standalone` });
		expect(await read(root, 'apps/shell/index.html')).toContain(`<title>${title}</title>`);
		expect(await read(root, 'apps/shell/src/title.ts')).toContain(title);
	});

	it('uses the title given by --title and keeps the folder name', async () => {
		const { root, code } = await init(['--title', 'Back Office']);

		expect(code).toBe(0);
		expect((await manifest(root, '.')).name).toBe('my-app');
		expect(await read(root, 'apps/shell/index.html')).toContain('<title>Back Office</title>');
		expect(await read(root, 'apps/shell/src/title.ts')).toContain('Back Office');
		expect(await read(root, 'README.md')).toContain('Back Office');
	});

	it('escapes a title with quotes and angle brackets', async () => {
		const title = `A "quoted" <b> title's \\ end`;

		const { root, code, output } = await init(['--title', title]);

		expect(code, output).toBe(0);
		expect(await read(root, 'apps/shell/index.html')).toContain('&lt;b&gt;');
		expect(await read(root, 'apps/shell/index.html')).not.toContain('<b>');
		expect(await read(root, 'apps/shell/src/title.ts')).toContain(JSON.stringify(title));
		expect(await read(root, 'README.md')).toContain(title);
		for (const path of (await filesOf(root)).filter((file) => /\.tsx?$/.test(file) && !file.endsWith('.d.ts'))) {
			await expect(transformWithOxc(await read(root, path), path), path).resolves.toBeDefined();
		}
	});
});

describe('mfe init generated configuration', () => {
	it('writes mfe.json with the shell, no remote and the standalone module', async () => {
		const { root } = await initialised();

		expect(await readJson(root, 'mfe.json')).toEqual({
			shell: { path: 'apps/shell', port: 4100 },
			remotes: {},
			standalone: '@my-app/platform/standalone',
		});
	});

	it('ignores build and local files', async () => {
		const { root } = await initialised();

		const ignored = (await read(root, '.gitignore')).split('\n').filter((line) => line !== '');

		expect(ignored).toEqual(['node_modules', 'dist', '.__mf__temp', '*.local']);
	});

	it('writes the shell manifest with the known versions and the scripts of a React remote', async () => {
		const { root } = await initialised(pnpmAgent);
		await runCli(['add', 'orders', '--react'], root);

		const shell = await manifest(root, 'apps/shell');

		const known = (names: string[]) => Object.fromEntries(names.map((name) => [name, resolveVersion(name, [])]));
		expect(shell.dependencies).toEqual({
			'@my-app/platform': 'workspace:*',
			...known(['react', 'react-dom', 'react-router']),
			frontweave: frontweaveSpec,
		});
		expect(shell.devDependencies).toEqual({
			...known(['@types/react', '@types/react-dom', '@vitejs/plugin-react', 'vite']),
			typescript: '6.0.3',
		});
		expect(Object.keys(shell.scripts ?? {}).sort()).toEqual(['build', 'dev', 'preview', 'type-check']);
		expect(shell.scripts).toEqual((await manifest(root, 'apps/orders')).scripts);
	});

	it('writes the platform manifest', async () => {
		const { root } = await initialised();

		const value = await manifest(root, 'packages/platform');

		expect(value.exports).toEqual({
			'.': './src/index.ts',
			'./standalone': './src/standalone.ts',
			'./styles.css': './src/styles.css',
		});
		expect(value.dependencies).toEqual({ frontweave: frontweaveSpec });
		expect(value.devDependencies).toEqual({ typescript: '6.0.3' });
		expect(value.scripts).toEqual({ 'type-check': 'tsc -p tsconfig.json' });
	});

	it('configures TypeScript for the shell and for a platform without vite', async () => {
		const { root } = await initialised();

		const shell = await readJson<Tsconfig>(root, 'apps/shell/tsconfig.json');
		const platform = await readJson<Tsconfig>(root, 'packages/platform/tsconfig.json');

		expect(shell.compilerOptions['jsx']).toBe('react-jsx');
		expect(platform.compilerOptions['resolveJsonModule']).toBe(true);
		expect(platform.compilerOptions['types']).toEqual([]);
		expect(platform.include).not.toContain('vite.config.ts');
	});

	it('lets the dev server and check accept the fresh workspace', async () => {
		const { root } = await initialised();
		await installEverything(root, ['apps/shell']);

		const { code, lines, output } = await runCli(['check', '--offline'], root);

		expect(lines).toContain('ok shell');
		expect(lines.filter((line) => /^(error|warning) /.test(line))).toEqual([]);
		expect(code, output).toBe(0);
	});

	it('writes no U+2014 and reports none', async () => {
		const { root, output } = await initialised(pnpmAgent);

		expect(output).not.toContain('\u2014');
		for (const path of await filesOf(root)) {
			expect(await read(root, path), path).not.toContain('\u2014');
		}
	});
});

describe('mfe init generated styles', () => {
	const variables = [
		'--background',
		'--foreground',
		'--card',
		'--card-foreground',
		'--primary',
		'--primary-foreground',
		'--muted',
		'--muted-foreground',
		'--destructive',
		'--border',
		'--ring',
		'--radius',
	];

	const rules = (css: string) =>
		[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector = '', body = '']) => ({
			selector: selector.trim().replaceAll('"', "'"),
			declarations: Object.fromEntries(
				body
					.split(';')
					.map((declaration) => declaration.split(/:(.*)/s).map((part) => part.trim()))
					.filter(([property]) => property !== '')
					.map(([property = '', value = '']) => [property, value]),
			),
		}));

	const declarationsOf = (css: string, selector: string) =>
		rules(css.slice(css.indexOf(':root'))).find((rule) => rule.selector === selector)?.declarations ?? {};

	it.each([
		[':root', 'light'],
		[":root[data-theme='dark']", 'dark'],
	])('defines the variables of %s with the values of the demo tokens', async (selector, scheme) => {
		const { root } = await initialised();
		const tokens = await readFile(join(packageRoot, '../../examples/platform/src/styles/tokens.css'), 'utf8');

		const declarations = declarationsOf(await read(root, 'packages/platform/src/styles.css'), selector);
		const reference = declarationsOf(tokens, selector);

		expect(declarations['color-scheme']).toBe(scheme);
		for (const name of variables.filter((variable) => reference[variable] !== undefined)) {
			expect(declarations[name], name).toBe(reference[name]);
		}
		if (selector === ':root') {
			expect(Object.keys(declarations)).toEqual(expect.arrayContaining(variables));
		}
	});

	it('styles no element but body', async () => {
		const { root } = await initialised();

		const css = await read(root, 'packages/platform/src/styles.css');

		expect(rules(css).map((rule) => rule.selector)).toEqual([':root', ":root[data-theme='dark']", 'body']);
	});
});

describe('mfe init generated theme', () => {
	const loadTheme = async (stored: Record<string, string>, prefersDark: boolean) => {
		const { root } = await initialised();
		const sandbox = await createWorkspace();
		await cp(join(packageRoot, 'src/store'), join(sandbox, 'store'), { recursive: true });
		const source = await read(root, 'packages/platform/src/theme.ts');
		await writeFiles(sandbox, { 'theme.ts': source.replace("'frontweave/store'", "'./store/index'") });

		const storage = new Map(Object.entries(stored));
		const localStorage = {
			getItem: (key: string) => storage.get(key) ?? null,
			setItem: (key: string, value: string) => void storage.set(key, value),
		};
		const matchMedia = (query: string) => ({ matches: prefersDark && query === '(prefers-color-scheme: dark)' });
		const dataset: Record<string, string> = {};
		const document = { documentElement: { dataset } };
		vi.stubGlobal('localStorage', localStorage);
		vi.stubGlobal('matchMedia', matchMedia);
		vi.stubGlobal('document', document);
		vi.stubGlobal('window', { localStorage, matchMedia, document });

		const module = (await import(join(sandbox, 'theme.ts'))) as {
			createTheme(): { get(): string; set(next: string): void };
		};
		return { theme: module.createTheme(), storage, dataset };
	};

	it.each<[string, Record<string, string>, boolean, string]>([
		['follows a dark system', {}, true, 'dark'],
		['follows a light system', {}, false, 'light'],
		['prefers the stored light theme', { 'my-app:theme': 'light' }, true, 'light'],
		['prefers the stored dark theme', { 'my-app:theme': 'dark' }, false, 'dark'],
		['ignores an invalid stored theme', { 'my-app:theme': 'blue' }, true, 'dark'],
	])('%s and applies it without saving', async (_, stored, prefersDark, expected) => {
		const { theme, storage, dataset } = await loadTheme(stored, prefersDark);

		expect(theme.get()).toBe(expected);
		expect(dataset['theme']).toBe(expected);
		expect(Object.fromEntries(storage)).toEqual(stored);
	});

	it('applies and saves each change', async () => {
		const { theme, storage, dataset } = await loadTheme({}, false);

		theme.set('dark');
		expect(dataset['theme']).toBe('dark');
		expect(storage.get('my-app:theme')).toBe('dark');

		theme.set('light');
		expect(dataset['theme']).toBe('light');
		expect(storage.get('my-app:theme')).toBe('light');
	});
});

describe('mfe init refusals', () => {
	const notEmpty = /^Folder .*site already exists and is not empty$/m;

	it.each<[string, string[], Files, RegExp]>([
		['a folder with a file', ['site'], { 'site/notes.txt': 'keep' }, notEmpty],
		['a folder with a hidden file beside .git', ['site'], { 'site/.git/HEAD': '', 'site/.env': '' }, notEmpty],
		['a file', ['site'], { site: 'keep' }, notEmpty],
		['a folder that has an mfe.json', ['site'], { 'site/mfe.json': '{}' }, /already exists/],
		[
			'a missing folder below an mfe.json',
			['apps/site'],
			{ 'mfe.json': '{}' },
			/mfe\.json already exists: use mfe add to create a remote/,
		],
		['a name without letters or digits', ['___'], {}, /letters or digits/i],
		['two folders', ['site', 'other'], {}, /Usage: mfe init \[folder\] \[--title <title>\]/],
		['an unknown option', ['site', '--vue'], {}, /--vue[\s\S]*--title|--title[\s\S]*--vue/],
	])('refuses %s and writes nothing', async (_, argv, files, message) => {
		const root = await createWorkspace(files);
		const before = await snapshot(root);

		const { code, output } = await runCli(['init', ...argv], root);

		expect(code).toBe(1);
		expect(output).toMatch(message);
		expect(output).not.toMatch(/^\s+at /m);
		await expect(snapshot(root)).resolves.toEqual(before);
	});

	it('refuses to run twice', async () => {
		const { root } = await initialised();
		const before = await snapshot(root);

		const { code } = await runCli(['init'], root);

		expect(code).toBe(1);
		await expect(snapshot(root)).resolves.toEqual(before);
	});
});

describe('mfe init usage', () => {
	it('is documented by --help', async () => {
		const root = await createWorkspace();

		const { output } = await runCli(['--help'], root);

		expect(output).toMatch(/^\s+init\b/m);
		expect(output).toContain('--title');
	});

	it('is listed by the unknown command message', async () => {
		const root = await createWorkspace();

		const { code, output } = await runCli(['deploy'], root);

		expect(code).toBe(1);
		expect(output).toContain('init');
	});
});
