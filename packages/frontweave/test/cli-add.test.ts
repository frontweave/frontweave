import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './support/cli.js';
import { createWorkspace, removeWorkspaces, snapshot, type Files } from './support/workspace.js';

const config = {
	shell: { path: 'apps/shell', port: 5270, url: 'http://localhost:5280' },
	remotes: {
		zeta: { path: 'apps/zeta', port: 5272, url: 'http://localhost:5282', title: 'Zeta' },
		alpha: { path: 'apps/alpha', port: 5271, url: 'https://alpha.example.com' },
	},
};

type Manifest = {
	name?: string;
	dependencies?: Record<string, string>;
	devDependencies?: Record<string, string>;
};

const shellManifest = {
	name: '@acme/shell',
	dependencies: { frontweave: '1.2.3', react: '19.0.7', 'react-dom': '19.0.7', 'react-router': '8.0.9' },
	devDependencies: { '@vitejs/plugin-react': '6.0.9', vite: '8.0.9', typescript: '7.0.9' },
};

const zetaManifest = {
	name: '@acme/zeta',
	dependencies: { vue: '3.4.99', 'vue-router': '5.0.99' },
	devDependencies: { '@vitejs/plugin-vue': '6.0.99' },
};

const workspace = (changes: Files = {}) =>
	createWorkspace({
		'mfe.json': config,
		'apps/shell/package.json': shellManifest,
		'apps/zeta/package.json': zetaManifest,
		'apps/alpha/package.json': { name: '@acme/alpha' },
		...changes,
	});

const read = (root: string, path: string) => readFile(join(root, path), 'utf8');

const manifest = async (root: string, path = 'apps/reports/package.json'): Promise<Manifest> =>
	JSON.parse(await read(root, path));

const mfeJson = async (root: string): Promise<typeof config & { remotes: Record<string, object> }> =>
	JSON.parse(await read(root, 'mfe.json'));

const allDependencies = (value: Manifest) => ({ ...value.dependencies, ...value.devDependencies });

const sources = async (root: string, app = 'apps/reports') => Object.values(await snapshot(join(root, app))).join('\n');

const either = (root: string, stem: string) => [`${stem}.ts`, `${stem}.tsx`].find((path) => existsSync(join(root, path))) ?? '';

const add = async (argv: string[], changes: Files = {}) => {
	const root = await workspace(changes);
	const result = await runCli(['add', ...argv], root);
	return { root, ...result };
};

afterEach(removeWorkspaces);

describe.each([
	['react', ['react', 'react-dom', 'react-router', '@vitejs/plugin-react']],
	['vue', ['vue', 'vue-router', '@vitejs/plugin-vue']],
	['svelte', ['svelte', '@sveltejs/vite-plugin-svelte']],
	['angular', ['@angular/core', '@angular/router', '@angular/platform-browser', '@analogjs/vite-plugin-angular']],
])('mfe add --%s', (framework, packages) => {
	it('creates an app with its files, two pages and the dependencies of the framework', async () => {
		const { root, code, output } = await add(['reports', `--${framework}`, '--title', 'Rapports']);

		expect(output).toContain('vite.config.ts');
		expect(code).toBe(0);
		for (const file of ['package.json', 'index.html', 'tsconfig.json', 'vite.config.ts']) {
			expect(existsSync(join(root, 'apps/reports', file)), file).toBe(true);
			expect(output).toContain(file);
		}
		for (const stem of ['main', 'bootstrap', 'App']) {
			expect(either(root, `apps/reports/src/${stem}`), stem).not.toBe('');
		}
		const value = await manifest(root);
		expect(value.name).toBe('@acme/reports');
		expect(Object.keys(allDependencies(value))).toEqual(expect.arrayContaining([...packages, 'frontweave', 'vite']));
		const written = await sources(root);
		expect(written).toContain('Rapports');
		expect(written).toContain('/example');
		expect(await read(root, 'apps/reports/vite.config.ts')).toContain('mfeRemote(');
		expect(await read(root, either(root, 'apps/reports/src/bootstrap'))).toContain('frontweave/app');
	});

	it('writes no U+2014 and only the needed Angular option', async () => {
		const { root } = await add(['reports', `--${framework}`]);

		const viteConfig = await read(root, 'apps/reports/vite.config.ts');
		expect(await sources(root)).not.toContain('\u2014');
		expect(viteConfig.includes('externalizeStyles: false')).toBe(framework === 'angular');
	});
});

describe('mfe add entry in mfe.json', () => {
	it('appends path, port and title, keeping order and tabs', async () => {
		const { root, code } = await add(['reports', '--react', '--title', 'Rapports']);

		expect(code).toBe(0);
		const value = await mfeJson(root);
		expect(Object.keys(value)).toEqual(['shell', 'remotes']);
		expect(Object.keys(value.remotes)).toEqual(['zeta', 'alpha', 'reports']);
		expect(value.remotes).toEqual({
			...config.remotes,
			reports: { path: 'apps/reports', port: 5273, title: 'Rapports' },
		});
		expect(value.shell).toEqual(config.shell);
		const text = await read(root, 'mfe.json');
		expect(text).toMatch(/^\t"remotes"/m);
		expect(text).toMatch(/^\t\t"reports"/m);
		expect(text).not.toMatch(/^ +/m);
	});

	it('skips the ports used in urls', async () => {
		const zeta = { ...config.remotes.zeta, url: 'http://localhost:5273' };

		const { root } = await add(['reports', '--react'], {
			'mfe.json': { ...config, remotes: { ...config.remotes, zeta } },
		});

		expect((await mfeJson(root)).remotes['reports']).toMatchObject({ port: 5274 });
	});

	it('creates the app in the folder given by --path', async () => {
		const { root, code } = await add(['reports', '--react', '--path', 'modules/monthly']);

		expect(code).toBe(0);
		expect(existsSync(join(root, 'modules/monthly/package.json'))).toBe(true);
		expect(existsSync(join(root, 'apps/reports'))).toBe(false);
		expect((await mfeJson(root)).remotes['reports']).toMatchObject({ path: 'modules/monthly' });
	});

	it('accepts an existing empty folder', async () => {
		const root = await workspace();
		await mkdir(join(root, 'apps/reports'));

		const { code } = await runCli(['add', 'reports', '--react'], root);

		expect(code).toBe(0);
		expect(existsSync(join(root, 'apps/reports/package.json'))).toBe(true);
	});
});

describe('mfe add in another port range', () => {
	it('takes the port after the highest one of the file', async () => {
		const { root, code, output } = await add(['reports', '--react'], {
			'mfe.json': {
				shell: { path: 'apps/shell', port: 6100 },
				remotes: { zeta: { path: 'apps/zeta', port: 6101 } },
			},
		});

		expect(code, output).toBe(0);
		expect((await mfeJson(root)).remotes['reports']).toMatchObject({ port: 6102 });
	});
});

describe('mfe add refusals', () => {
	it.each<[string, string[], Files, RegExp]>([
		['a name with a capital', ['Reports', '--react'], {}, /Reports/],
		['a name with an underscore', ['my_reports', '--react'], {}, /my_reports/],
		['a name starting with a digit', ['2reports', '--react'], {}, /2reports/],
		['an existing name', ['alpha', '--react'], {}, /alpha/],
		['a non empty folder', ['reports', '--react'], { 'apps/reports/notes.txt': 'keep' }, /reports/],
		['no framework', ['reports'], {}, /--react|--vue/],
		['two frameworks', ['reports', '--react', '--vue'], {}, /--react|--vue/],
		['an unknown option', ['reports', '--react', '--solid'], {}, /--solid/],
		['no name', ['--react'], {}, /name/i],
	])('refuses %s and writes nothing', async (_, argv, changes, message) => {
		const root = await workspace(changes);
		const before = await snapshot(root);

		const { code, output } = await runCli(['add', ...argv], root);

		expect(code).toBe(1);
		expect(output).toMatch(message);
		expect(output).not.toMatch(/^\s+at /m);
		await expect(snapshot(root)).resolves.toEqual(before);
	});
});

describe('mfe add wiring', () => {
	it('copies the versions of the shell', async () => {
		const { root } = await add(['reports', '--react']);

		expect(allDependencies(await manifest(root))).toMatchObject({
			frontweave: '1.2.3',
			react: '19.0.7',
			'react-dom': '19.0.7',
			'react-router': '8.0.9',
			'@vitejs/plugin-react': '6.0.9',
			vite: '8.0.9',
		});
	});

	it('never writes a workspace version of frontweave when no app declares it', async () => {
		const { frontweave: _frontweave, ...dependencies } = shellManifest.dependencies;
		const { root, code } = await add(['reports', '--react'], {
			'apps/shell/package.json': { ...shellManifest, dependencies },
		});

		expect(code).toBe(0);
		expect(allDependencies(await manifest(root))['frontweave']).toMatch(/^file:.*frontweave$/);
	});

	it('copies the versions of another remote', async () => {
		const { root } = await add(['reports', '--vue']);

		expect(allDependencies(await manifest(root))).toMatchObject({
			vue: '3.4.99',
			'vue-router': '5.0.99',
			'@vitejs/plugin-vue': '6.0.99',
		});
	});

	it('bootstraps with the standalone module of mfe.json and depends on its package', async () => {
		const { root } = await add(['reports', '--react'], {
			'mfe.json': { ...config, standalone: '@acme/platform/standalone' },
			'apps/shell/package.json': {
				...shellManifest,
				dependencies: { ...shellManifest.dependencies, '@acme/platform': 'workspace:*' },
			},
		});

		expect(await read(root, either(root, 'apps/reports/src/bootstrap'))).toContain('@acme/platform/standalone');
		expect(allDependencies(await manifest(root))).toMatchObject({ '@acme/platform': 'workspace:*' });
		expect(await mfeJson(root)).toMatchObject({ standalone: '@acme/platform/standalone' });
	});

	it('uses mountStandalone without a standalone module', async () => {
		const { root } = await add(['reports', '--react']);

		const bootstrap = await read(root, either(root, 'apps/reports/src/bootstrap'));
		expect(bootstrap).toContain('mountStandalone');
		expect(bootstrap).toContain('frontweave/app');
	});

	it('excludes frontweave from the React transform only for a workspace dependency', async () => {
		const linked = await add(['reports', '--react'], {
			'apps/shell/package.json': {
				...shellManifest,
				dependencies: { ...shellManifest.dependencies, frontweave: 'workspace:*' },
			},
		});
		const released = await add(['reports', '--react']);

		expect(await read(linked.root, 'apps/reports/vite.config.ts')).toMatch(/exclude[\s\S]*frontweave/);
		expect(await read(released.root, 'apps/reports/vite.config.ts')).not.toContain('exclude');
	});
});

describe('mfe add next steps', () => {
	it.each([
		['pnpm', 'pnpm-lock.yaml', 'pnpm exec'],
		['npm', 'package-lock.json', 'npx'],
		['yarn', 'yarn.lock', 'yarn'],
		['bun', 'bun.lock', 'bunx'],
	])('gives the %s commands and the page url', async (manager, lockfile, exec) => {
		const { output } = await add(['reports', '--react'], { [lockfile]: '' });

		expect(output).toMatch(new RegExp(`(?<![a-z])${manager} install`));
		expect(output).toMatch(new RegExp(`(?<![a-z])${exec} mfe dev reports`));
		expect(output).toContain('http://localhost:5270/reports');
	});

	it('detects pnpm from pnpm-workspace.yaml when there is no lockfile', async () => {
		const { output } = await add(['reports', '--react'], { 'pnpm-workspace.yaml': "packages:\n  - 'apps/*'\n" });

		expect(output).toContain('pnpm exec mfe dev reports');
	});

	it('prefers a lockfile over pnpm-workspace.yaml', async () => {
		const { output } = await add(['reports', '--react'], { 'pnpm-workspace.yaml': '', 'yarn.lock': '' });

		expect(output).toContain('yarn mfe dev reports');
		expect(output).not.toContain('pnpm');
	});
});
