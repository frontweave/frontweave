import { symlink } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
	CONFIG_FILE,
	findConfig,
	findRemoteByPath,
	loadConfig,
	parseConfig,
	readPackageDependencies,
	remoteTitle,
	remoteUrlVariable,
} from '../src/config/index.js';
import { createWorkspace, removeWorkspaces } from './support/workspace.js';

const shell = { path: 'apps/shell', port: 6100, url: 'http://localhost:6200' };

const orders = { path: 'apps/orders', port: 6101, url: 'https://orders.example.com', title: 'Commandes' };

const valid = {
	shell,
	remotes: { orders, 'annual-review': { url: 'https://review.example.com' } },
	standalone: '@demo/platform/standalone',
};

const withRemote = (remote: unknown, name = 'orders') => ({ shell, remotes: { [name]: remote } });

const problems = (value: unknown): string[] => {
	try {
		parseConfig(value);
	} catch (error) {
		return error instanceof Error ? error.message.split('\n') : [];
	}
	throw new Error('parseConfig accepted an invalid value');
};

afterEach(removeWorkspaces);

describe('parseConfig', () => {
	it('returns a valid configuration unchanged', () => {
		expect(parseConfig(valid)).toEqual(valid);
	});

	it('accepts a remote with exposes, one without url and one without path', () => {
		const config = {
			shell: { path: 'apps/shell', port: 6100 },
			remotes: {
				a: { path: 'apps/a', port: 1, exposes: { './Widget': './src/Widget.ts' } },
				b: { url: 'http://b.example.com' },
				c2: { path: 'apps/c', port: 65535 },
			},
		};

		expect(parseConfig(config)).toEqual(config);
	});

	it('lists every problem on its own line prefixed with the file name', () => {
		const lines = problems({
			shell: { path: 'apps/shell', port: 0 },
			remotes: { Orders: { url: 'https://orders.example.com' }, stock: {} },
			extra: true,
		});

		expect(lines.length).toBeGreaterThanOrEqual(4);
		for (const line of lines) {
			expect(line.startsWith('mfe.json: ')).toBe(true);
		}
		const message = lines.join('\n');
		expect(message).toContain('Orders');
		expect(message).toContain('stock');
		expect(message).toContain('extra');
	});

	it.each([null, 'mfe', 3, []])('refuses %j as a configuration', (value) => {
		expect(() => parseConfig(value)).toThrow(/^mfe\.json: /);
	});

	it.each(['Orders', '1orders', '-orders', 'my_orders', 'my orders', ''])('refuses the remote name "%s"', (name) => {
		expect(problems(withRemote(orders, name)).join('\n')).toContain(name);
	});

	it.each<[string, object]>([
		['a path without port', { path: 'apps/orders', url: 'https://orders.example.com' }],
		['a port without path', { port: 6101, url: 'https://orders.example.com' }],
		['neither path nor url', { title: 'Commandes' }],
	])('refuses a remote with %s', (_, remote) => {
		expect(problems(withRemote(remote)).join('\n')).toContain('orders');
	});

	it.each([0, 65536, -1, 6101.5, '6101'])('refuses the port %j', (port) => {
		expect(problems(withRemote({ path: 'apps/orders', port })).join('\n')).toContain('orders');
	});

	it('refuses two remotes on the same port', () => {
		const lines = problems({
			shell,
			remotes: { orders, stock: { path: 'apps/stock', port: orders.port } },
		});

		expect(lines.join('\n')).toContain(String(orders.port));
	});

	it('refuses a remote on the port of the shell', () => {
		const lines = problems(withRemote({ path: 'apps/orders', port: shell.port }));

		expect(lines.join('\n')).toContain(String(shell.port));
	});

	it.each(['ftp://orders.example.com', 'orders.example.com', '/orders', ''])('refuses the url "%s"', (url) => {
		expect(problems(withRemote({ url })).join('\n')).toContain('orders');
		expect(problems({ shell: { ...shell, url }, remotes: {} }).join('\n')).toContain('shell');
	});

	it.each<[string, unknown]>([
		['colour', { ...valid, colour: 'red' }],
		['exposes', { ...valid, shell: { ...shell, exposes: {} } }],
		['prot', withRemote({ ...orders, prot: 1 })],
	])('refuses the unknown key %s by name', (key, value) => {
		expect(problems(value).join('\n')).toContain(key);
	});
});

describe('names', () => {
	it('derives the url variable of a remote', () => {
		expect(remoteUrlVariable('orders')).toBe('MFE_ORDERS_URL');
		expect(remoteUrlVariable('annual-review')).toBe('MFE_ANNUAL_REVIEW_URL');
	});

	it('uses the given title, else the name with spaces and a first capital', () => {
		expect(remoteTitle('orders', 'Commandes')).toBe('Commandes');
		expect(remoteTitle('orders')).toBe('Orders');
		expect(remoteTitle('annual-team-review')).toBe('Annual team review');
	});
});

describe('configuration file', () => {
	it('is named mfe.json', () => {
		expect(CONFIG_FILE).toBe('mfe.json');
	});

	it('is found by walking up from a nested directory', async () => {
		const root = await createWorkspace({ 'mfe.json': valid, 'apps/orders/src/App.ts': '' });
		const expected = { file: join(root, 'mfe.json'), root, config: valid };

		expect(findConfig(join(root, 'apps/orders/src'))).toEqual(expected);
		expect(loadConfig(root)).toEqual(expected);
	});

	it('is reported as absent by findConfig', async () => {
		const root = await createWorkspace();

		expect(findConfig(root)).toBeUndefined();
	});

	it('is required by loadConfig, which names the two ways out', async () => {
		const root = await createWorkspace();

		expect(() => loadConfig(root)).toThrow(/mfe\.json/);
		expect(() => loadConfig(root)).toThrow(/option/i);
	});

	it('is validated when loaded', async () => {
		const root = await createWorkspace({ 'mfe.json': { ...valid, colour: 'red' } });

		expect(() => loadConfig(root)).toThrow(/mfe\.json: .*colour/);
	});

	it('is named when it is not valid JSON', async () => {
		const root = await createWorkspace({ 'mfe.json': '{ "shell": ' });

		expect(() => loadConfig(root)).toThrow(/mfe\.json/);
	});
});

describe('findRemoteByPath', () => {
	const load = async () => {
		const root = await createWorkspace({ 'mfe.json': valid, 'apps/orders/package.json': {}, 'apps/other/package.json': {} });
		return { root, loaded: loadConfig(root) };
	};

	it('returns the name and entry of the remote of a directory', async () => {
		const { root, loaded } = await load();

		expect(findRemoteByPath(loaded, join(root, 'apps/orders'))).toEqual({ name: 'orders', remote: orders });
	});

	it('compares real paths', async () => {
		const { root, loaded } = await load();
		await symlink(join(root, 'apps/orders'), join(root, 'linked'));

		expect(findRemoteByPath(loaded, join(root, 'linked'))?.name).toBe('orders');
	});

	it('returns nothing for a directory without remote', async () => {
		const { root, loaded } = await load();

		expect(findRemoteByPath(loaded, join(root, 'apps/other'))).toBeUndefined();
	});
});

describe('readPackageDependencies', () => {
	it('merges dependencies and devDependencies', async () => {
		const root = await createWorkspace({
			'package.json': { dependencies: { react: '19.0.0' }, devDependencies: { vite: '8.0.0' } },
		});

		expect(readPackageDependencies(root)).toEqual({ react: '19.0.0', vite: '8.0.0' });
	});

	it('returns nothing for a package without dependencies', async () => {
		const root = await createWorkspace({ 'package.json': { name: 'empty' } });

		expect(readPackageDependencies(root)).toEqual({});
	});
});
