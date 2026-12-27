import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { federation } from '@module-federation/vite';
import { build, createServer, resolveConfig } from 'vite';
import type { Plugin, UserConfig } from 'vite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { mfeHost, mfeRemote, resolveRemotes } from '../src/vite/index.js';
import type { HostOptions, HostRemote } from '../src/vite/index.js';

vi.mock('@module-federation/vite', () => ({ federation: vi.fn(() => []) }));

const virtualId = 'virtual:frontweave/remotes';

const remotes: Record<string, HostRemote> = {
	catalog: { url: 'https://catalog.prod', localUrl: 'http://localhost:5171' },
	cart: { url: 'https://cart.prod', localUrl: 'http://localhost:5172' },
};

const hostOptions: HostOptions = { name: 'host', remotes, shared: [] };

const deployed = { catalog: { url: 'https://catalog.prod' }, cart: { url: 'https://cart.prod' } };

let root = '';

const evaluate = (code: string): unknown => new Function(code.replace(/^export const .*$/m, '').replace('export default', 'return'))();

const servedRemotes = async (options: HostOptions) => {
	const server = await createServer({
		configFile: false,
		root,
		logLevel: 'silent',
		server: { middlewareMode: true, ws: false },
		optimizeDeps: { noDiscovery: true },
		plugins: mfeHost(options),
	});
	try {
		const container = server.environments.client.pluginContainer;
		const resolved = await container.resolveId(virtualId);
		const loaded = await container.load(resolved?.id ?? virtualId);
		const code = typeof loaded === 'string' ? loaded : loaded?.code;
		return evaluate(String(code));
	} finally {
		await server.close();
	}
};

const builtRemotes = async (options: HostOptions) => {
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
		root,
		logLevel: 'silent',
		plugins: [mfeHost(options), capture],
		build: { write: false, minify: false, rolldownOptions: { input: join(root, 'entry.js') } },
	});
	return evaluate(code);
};

const federationOptions = () => vi.mocked(federation).mock.lastCall?.[0];

beforeAll(async () => {
	root = await mkdtemp(join(tmpdir(), 'frontweave-vite-'));
	await writeFile(join(root, 'entry.js'), `import remotes from '${virtualId}';\nconsole.log(remotes);\n`);
});

afterAll(async () => {
	await rm(root, { recursive: true, force: true });
});

beforeEach(() => {
	vi.stubEnv('MFE_LOCAL', '');
	vi.mocked(federation).mockClear();
});

afterEach(() => {
	vi.unstubAllEnvs();
});

describe('resolveRemotes', () => {
	it('uses the deployed url of every remote when none is local', () => {
		expect(resolveRemotes(remotes, [])).toEqual(deployed);
	});

	it('uses localUrl for local remotes only', () => {
		expect(resolveRemotes(remotes, ['catalog'])).toEqual({
			catalog: { url: 'http://localhost:5171' },
			cart: { url: 'https://cart.prod' },
		});
	});

	it('throws naming an unknown local remote', () => {
		expect(() => resolveRemotes(remotes, ['ghost'])).toThrow(/ghost/);
	});

	it('throws naming a local remote without localUrl', () => {
		expect(() => resolveRemotes({ search: { url: 'https://search.prod' } }, ['search'])).toThrow(/search/);
	});
});

describe('mfeHost virtual remotes module', () => {
	it('exposes the deployed urls in dev without local remotes', async () => {
		await expect(servedRemotes(hostOptions)).resolves.toEqual(deployed);
	});

	it('reads local remotes from MFE_LOCAL, trimming and ignoring empty entries', async () => {
		vi.stubEnv('MFE_LOCAL', ' catalog , ,cart,');

		await expect(servedRemotes(hostOptions)).resolves.toEqual({
			catalog: { url: 'http://localhost:5171' },
			cart: { url: 'http://localhost:5172' },
		});
	});

	it('prefers the localRemotes option over MFE_LOCAL', async () => {
		vi.stubEnv('MFE_LOCAL', 'catalog');

		await expect(servedRemotes({ ...hostOptions, localRemotes: ['cart'] })).resolves.toEqual({
			catalog: { url: 'https://catalog.prod' },
			cart: { url: 'http://localhost:5172' },
		});
	});

	it('ignores local remotes in build', async () => {
		vi.stubEnv('MFE_LOCAL', 'catalog');

		await expect(builtRemotes(hostOptions)).resolves.toEqual(deployed);
		await expect(builtRemotes({ ...hostOptions, localRemotes: ['cart'] })).resolves.toEqual(deployed);
	});

	it('fails in dev on an unknown local remote', async () => {
		vi.stubEnv('MFE_LOCAL', 'ghost');

		await expect(async () => servedRemotes(hostOptions)).rejects.toThrow(/ghost/);
	});

	it('fails in dev on a local remote without localUrl', async () => {
		const options = { ...hostOptions, remotes: { search: { url: 'https://search.prod' } }, localRemotes: ['search'] };

		await expect(async () => servedRemotes(options)).rejects.toThrow(/search/);
	});
});

describe('federation settings', () => {
	it('configures the host with singleton shares, loaded-first and no static remotes', () => {
		mfeHost({ ...hostOptions, shared: ['react', '@demo/session'] });

		expect(federationOptions()).toMatchObject({
			name: 'host',
			shared: { react: { singleton: true }, '@demo/session': { singleton: true } },
			shareStrategy: 'loaded-first',
			dts: false,
			dev: { remoteHmr: true },
		});
		expect(Object.keys(federationOptions()?.remotes ?? {})).toEqual([]);
	});

	it('configures a remote with a manifest and a hashed entry filename', () => {
		mfeRemote({ name: 'catalog', exposes: { './ProductList': './src/ProductList.tsx' }, shared: ['react'] });

		expect(federationOptions()).toMatchObject({
			name: 'catalog',
			exposes: { './ProductList': './src/ProductList.tsx' },
			shared: { react: { singleton: true } },
			shareStrategy: 'loaded-first',
			dts: false,
			dev: { remoteHmr: true },
			manifest: true,
			filename: 'remoteEntry-[hash].js',
		});
	});
});

describe('mfeRemote vite config', () => {
	const resolved = (command: 'build' | 'serve', config: UserConfig = {}) =>
		resolveConfig(
			{
				...config,
				configFile: false,
				root,
				logLevel: 'silent',
				plugins: mfeRemote({ name: 'catalog', exposes: {}, shared: [] }),
			},
			command,
		);

	it('builds with a relative base by default', async () => {
		await expect(resolved('build')).resolves.toMatchObject({ base: './' });
	});

	it('keeps the base set by the user', async () => {
		await expect(resolved('build', { base: '/apps/catalog/' })).resolves.toMatchObject({ base: '/apps/catalog/' });
	});

	it('serves on a strict port with an origin derived from that port', async () => {
		const config = await resolved('serve', { server: { port: 5171 } });

		expect(config.server).toMatchObject({ strictPort: true, origin: 'http://localhost:5171' });
	});

	it('keeps the origin set by the user', async () => {
		const config = await resolved('serve', { server: { origin: 'https://catalog.dev' } });

		expect(config.server.origin).toBe('https://catalog.dev');
	});

	it('throws a clear error in serve without port or origin', async () => {
		await expect(async () => resolved('serve')).rejects.toThrow(/port|origin/i);
	});
});
