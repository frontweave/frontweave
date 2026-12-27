import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { federation } from '@module-federation/vite';
import { build, createServer, resolveConfig } from 'vite';
import type { Plugin, PluginOption, UserConfig } from 'vite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mfeHost, mfeRemote } from '../src/vite/index.js';
import { createWorkspace, removeWorkspaces, type Files } from './support/workspace.js';

vi.mock('@module-federation/vite', () => ({ federation: vi.fn(() => []) }));

const virtualId = 'virtual:frontweave/remotes';

const config = {
	shell: { path: 'apps/shell', port: 6100, url: 'http://localhost:6200' },
	remotes: {
		team: { path: 'apps/team', port: 6104, url: 'http://localhost:6204', title: 'Équipe' },
		orders: { path: 'apps/orders', port: 6101, url: 'https://orders.example.com:8443' },
		'annual-review': { path: 'apps/review', port: 6102 },
		legacy: { url: 'https://legacy.example.com' },
	},
};

const reactDependencies = { react: '19.0.0', 'react-dom': '19.0.0' };

const variables = ['MFE_TEAM_URL', 'MFE_ORDERS_URL', 'MFE_ANNUAL_REVIEW_URL', 'MFE_LEGACY_URL', 'MFE_LOCAL'];

let evaluations = 0;

const workspace = async (files: Files = {}, mfeJson: object = config) =>
	createWorkspace({
		'mfe.json': mfeJson,
		'apps/shell/package.json': { dependencies: reactDependencies },
		'apps/shell/entry.js': `import remotes, { remoteList } from '${virtualId}';\nconsole.log(remotes, remoteList);\n`,
		'apps/team/package.json': { dependencies: reactDependencies },
		'apps/team/src/App.tsx': 'export default 1;\n',
		...files,
	});

const enter = (directory: string) => vi.spyOn(process, 'cwd').mockReturnValue(directory);

const enterApp = async (app: string, files: Files = {}, mfeJson?: object) => {
	const root = await workspace(files, mfeJson);
	const directory = join(root, 'apps', app);
	enter(directory);
	return { root, directory };
};

const resolve = (directory: string, plugins: () => PluginOption, command: 'build' | 'serve', user: UserConfig = {}) =>
	resolveConfig({ ...user, configFile: false, root: directory, logLevel: 'silent', plugins: [plugins()] }, command);

const federationOptions = () => vi.mocked(federation).mock.lastCall?.[0];

const sharedNames = () => Object.keys(federationOptions()?.shared ?? {}).sort();

const evaluate = async (directory: string, code: string): Promise<{ default: unknown; remoteList: unknown }> => {
	evaluations += 1;
	const file = join(directory, `evaluated-${evaluations}.mjs`);
	await writeFile(file, code);
	const module: { default: unknown; remoteList: unknown } = await import(/* @vite-ignore */ pathToFileURL(file).href);
	return { default: module.default, remoteList: module.remoteList };
};

const served = async (directory: string, plugins: PluginOption) => {
	const server = await createServer({
		configFile: false,
		root: directory,
		logLevel: 'silent',
		server: { middlewareMode: true, ws: false },
		optimizeDeps: { noDiscovery: true },
		plugins: [plugins],
	});
	try {
		const container = server.environments.client.pluginContainer;
		const resolved = await container.resolveId(virtualId);
		const loaded = await container.load(resolved?.id ?? virtualId);
		return await evaluate(directory, String(typeof loaded === 'string' ? loaded : loaded?.code));
	} finally {
		await server.close();
	}
};

const built = async (directory: string, plugins: PluginOption) => {
	let code = '';
	const capture: Plugin = {
		name: 'capture-remotes',
		enforce: 'post',
		transform(source, id) {
			if (id.endsWith(virtualId)) {
				code = source;
			}
		},
	};
	await build({
		configFile: false,
		root: directory,
		logLevel: 'silent',
		plugins: [plugins, capture],
		build: { write: false, minify: false, rolldownOptions: { input: join(directory, 'entry.js') } },
	});
	return evaluate(directory, code);
};

beforeEach(() => {
	for (const variable of variables) {
		vi.stubEnv(variable, undefined);
	}
	vi.mocked(federation).mockClear();
});

afterEach(async () => {
	vi.restoreAllMocks();
	vi.unstubAllEnvs();
	await removeWorkspaces();
});

describe('mfeRemote from mfe.json', () => {
	it('takes its name from the entry matching the current directory and exposes src/App', async () => {
		await enterApp('team');

		mfeRemote();

		expect(federationOptions()).toMatchObject({ name: 'team', exposes: { './App': './src/App.tsx' } });
	});

	it.each<[string, string[], string]>([
		['tsx before ts', ['ts', 'tsx'], 'tsx'],
		['ts before jsx', ['jsx', 'ts'], 'ts'],
		['jsx before js', ['js', 'jsx'], 'jsx'],
		['js alone', ['js'], 'js'],
	])('picks the App file in order: %s', async (_, extensions, expected) => {
		const files = Object.fromEntries(extensions.map((extension) => [`apps/orders/src/App.${extension}`, '']));
		await enterApp('orders', { 'apps/orders/package.json': {}, ...files });

		mfeRemote();

		expect(federationOptions()).toMatchObject({ name: 'orders', exposes: { './App': `./src/App.${expected}` } });
	});

	it('exposes what the entry declares instead of src/App', async () => {
		const exposes = { './Widget': './src/Widget.ts' };
		await enterApp('orders', { 'apps/orders/package.json': {} }, {
			...config,
			remotes: { orders: { ...config.remotes.orders, exposes } },
		});

		mfeRemote();

		expect(federationOptions()?.exposes).toEqual(exposes);
	});

	it('fails when there is nothing to expose', async () => {
		const { directory } = await enterApp('orders', { 'apps/orders/package.json': {} });

		await expect(async () => resolve(directory, mfeRemote, 'build')).rejects.toThrow(/App/);
	});

	it('fails naming the directory when no entry has its path', async () => {
		const { directory } = await enterApp('unknown', { 'apps/unknown/package.json': {} });

		await expect(async () => resolve(directory, mfeRemote, 'build')).rejects.toThrow(directory);
	});

	it('fails mentioning mfe.json when there is none', async () => {
		const directory = await createWorkspace({ 'package.json': {} });
		enter(directory);

		await expect(async () => resolve(directory, mfeRemote, 'build')).rejects.toThrow(/mfe\.json/);
	});

	it('shares react and react-dom when the app depends on react', async () => {
		await enterApp('team');

		mfeRemote();

		expect(sharedNames()).toEqual(['react', 'react-dom']);
	});

	it('shares nothing when the app does not depend on react', async () => {
		await enterApp('orders', { 'apps/orders/package.json': { dependencies: { vue: '3.5.0' } }, 'apps/orders/src/App.ts': '' });

		mfeRemote();

		expect(sharedNames()).toEqual([]);
	});

	it('adds the shared option to the detected packages', async () => {
		await enterApp('team');

		mfeRemote({ shared: ['@demo/session'] });

		expect(sharedNames()).toEqual(['@demo/session', 'react', 'react-dom']);
	});

	it.each<[string, Record<string, string>, string[]]>([
		[
			'React',
			{ react: '1', 'react-dom': '1', 'react-router': '1', 'left-pad': '1' },
			['react', 'react-dom', 'react-router'],
		],
		['Vue', { vue: '1', 'vue-router': '1', pinia: '1' }, ['vue', 'vue-router']],
		['Svelte', { svelte: '1' }, ['svelte']],
		[
			'Angular',
			{
				'@angular/common': '1',
				'@angular/compiler': '1',
				'@angular/core': '1',
				'@angular/forms': '1',
				'@angular/platform-browser': '1',
				'@angular/router': '1',
				rxjs: '1',
				tslib: '1',
				'@angular/animations': '1',
			},
			[
				'@angular/common',
				'@angular/compiler',
				'@angular/core',
				'@angular/forms',
				'@angular/platform-browser',
				'@angular/router',
				'rxjs',
				'tslib',
			],
		],
	])('dedupes the %s packages the app depends on', async (_, dependencies, expected) => {
		const { directory } = await enterApp('orders', {
			'apps/orders/package.json': { dependencies },
			'apps/orders/src/App.ts': '',
		});

		const resolved = await resolve(directory, mfeRemote, 'serve');

		expect([...(resolved.resolve.dedupe ?? [])].sort()).toEqual(expected);
	});

	it('serves and previews on the ports of the file, strictly', async () => {
		const { directory } = await enterApp('team');

		const resolved = await resolve(directory, mfeRemote, 'serve');

		expect(resolved.server).toMatchObject({ port: 6104, strictPort: true, origin: 'http://localhost:6104' });
		expect(resolved.preview).toMatchObject({ port: 6204, strictPort: true });
	});

	it('does not preview on the port of a url that is not on localhost', async () => {
		const { directory } = await enterApp('orders', { 'apps/orders/package.json': {}, 'apps/orders/src/App.ts': '' });

		const resolved = await resolve(directory, mfeRemote, 'serve');

		expect(resolved.preview.port).not.toBe(8443);
	});

	it('lets the values of vite.config win', async () => {
		const { directory } = await enterApp('team');

		const resolved = await resolve(directory, mfeRemote, 'serve', {
			server: { port: 6301, strictPort: false },
			preview: { port: 6302, strictPort: false },
		});

		expect(resolved.server).toMatchObject({ port: 6301, strictPort: false });
		expect(resolved.preview).toMatchObject({ port: 6302, strictPort: false });
	});
});

describe('mfeHost from mfe.json', () => {
	const local = (port: number) => ({ url: `http://localhost:${port}` });

	const deployed = {
		team: { url: 'http://localhost:6204' },
		orders: { url: 'https://orders.example.com:8443' },
		'annual-review': local(6102),
		legacy: { url: 'https://legacy.example.com' },
	};

	const remoteList = [
		{ name: 'team', title: 'Équipe' },
		{ name: 'orders', title: 'Orders' },
		{ name: 'annual-review', title: 'Annual review' },
		{ name: 'legacy', title: 'Legacy' },
	];

	const builtUrls = { ...config.remotes, 'annual-review': { url: 'https://review.example.com' } };

	const buildable = { ...config, remotes: builtUrls };

	it('is named shell and shares react', async () => {
		await enterApp('shell');

		mfeHost();

		expect(federationOptions()?.name).toBe('shell');
		expect(sharedNames()).toEqual(['react', 'react-dom']);
	});

	it('adds the shared option to the detected packages', async () => {
		await enterApp('shell');

		mfeHost({ shared: ['@demo/session'] });

		expect(sharedNames()).toEqual(['@demo/session', 'react', 'react-dom']);
	});

	it('takes server and preview ports from the shell entry', async () => {
		const { directory } = await enterApp('shell');

		const resolved = await resolve(directory, mfeHost, 'serve');

		expect(resolved.server).toMatchObject({ port: 6100, strictPort: true });
		expect(resolved.preview).toMatchObject({ port: 6200, strictPort: true });
		expect([...(resolved.resolve.dedupe ?? [])].sort()).toEqual(['react', 'react-dom']);
	});

	it('lists the remotes with their titles in file order', async () => {
		const { directory } = await enterApp('shell');

		const module = await served(directory, mfeHost());

		expect(module.remoteList).toEqual(remoteList);
		expect(Object.keys(module.default ?? {})).toEqual(remoteList.map((remote) => remote.name));
	});

	it('uses in dev the url of each remote, else its local url', async () => {
		const { directory } = await enterApp('shell');

		await expect(served(directory, mfeHost())).resolves.toMatchObject({ default: deployed });
	});

	it('uses in dev the local url of the remotes of MFE_LOCAL over env and url', async () => {
		vi.stubEnv('MFE_LOCAL', 'team,orders');
		vi.stubEnv('MFE_ORDERS_URL', 'https://orders.staging.example.com');
		const { directory } = await enterApp('shell');

		const module = await served(directory, mfeHost());

		expect(module.default).toEqual({ ...deployed, team: local(6104), orders: local(6101) });
	});

	it('uses in dev the url variable over the url', async () => {
		vi.stubEnv('MFE_ORDERS_URL', 'https://orders.staging.example.com');
		vi.stubEnv('MFE_ANNUAL_REVIEW_URL', 'https://review.staging.example.com');
		const { directory } = await enterApp('shell');

		const module = await served(directory, mfeHost());

		expect(module.default).toEqual({
			...deployed,
			orders: { url: 'https://orders.staging.example.com' },
			'annual-review': { url: 'https://review.staging.example.com' },
		});
	});

	it('builds with the url of each remote, ignoring MFE_LOCAL', async () => {
		vi.stubEnv('MFE_LOCAL', 'team,orders');
		const { directory } = await enterApp('shell', {}, buildable);

		const module = await built(directory, mfeHost());

		expect(module.default).toEqual({ ...deployed, 'annual-review': { url: 'https://review.example.com' } });
		expect(module.remoteList).toEqual(remoteList);
	});

	it('builds with the url variables over the urls', async () => {
		vi.stubEnv('MFE_TEAM_URL', 'https://team.ci.example.com');
		vi.stubEnv('MFE_ANNUAL_REVIEW_URL', 'https://review.ci.example.com');
		const { directory } = await enterApp('shell');

		const module = await built(directory, mfeHost());

		expect(module.default).toEqual({
			...deployed,
			team: { url: 'https://team.ci.example.com' },
			'annual-review': { url: 'https://review.ci.example.com' },
		});
	});

	it('fails the build naming the variable to set for a remote without url', async () => {
		const { directory } = await enterApp('shell');

		await expect(async () => built(directory, mfeHost())).rejects.toThrow(/MFE_ANNUAL_REVIEW_URL/);
	});
});

describe('remoteList with explicit options', () => {
	it('lists the given remotes with titles derived from their names', async () => {
		const directory = await createWorkspace();
		const remotes = {
			'annual-review': { url: 'https://review.example.com' },
			cart: { url: 'https://cart.example.com' },
		};

		const module = await served(directory, mfeHost({ name: 'host', remotes, shared: [] }));

		expect(module.remoteList).toEqual([
			{ name: 'annual-review', title: 'Annual review' },
			{ name: 'cart', title: 'Cart' },
		]);
		expect(module.default).toEqual(remotes);
	});
});
