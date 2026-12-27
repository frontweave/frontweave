import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createServer as createHttpServer, type Server } from 'node:http';
import { createServer, type Server as NetServer } from 'node:net';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { run } from '../src/cli/run.js';
import { runCli } from './support/cli.js';
import { createWorkspace, freePort, removeWorkspaces, type Files } from './support/workspace.js';

const binary = fileURLToPath(new URL('../bin/mfe.js', import.meta.url));

const names = ['shell', 'team', 'orders'] as const;

type App = (typeof names)[number];

type ServerRecord = { pid: number; cwd: string; mfeLocal: string };

const fakeVite = `#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';

const settings = JSON.parse(readFileSync('fake-server.json', 'utf8'));
writeFileSync('fake-record.json', JSON.stringify({ pid: process.pid, cwd: process.cwd(), mfeLocal: process.env.MFE_LOCAL ?? '' }));
console.log('serving ' + settings.name);
setTimeout(() => {
	createServer((request, response) => {
		response.end('ok');
		if (request.url === '/stop') {
			setImmediate(() => process.exit(0));
		}
	}).listen(settings.port, 'localhost', () => writeFileSync('listening', ''));
}, settings.delay);
`;

const roots: string[] = [];
const servers: (Server | NetServer)[] = [];
const children: ChildProcess[] = [];

const appFiles = (name: App, port: number, delay: number): Files => ({
	[`apps/${name}/package.json`]: { name: `@acme/${name}`, devDependencies: { vite: '8.0.0' } },
	[`apps/${name}/fake-server.json`]: { name, port, delay },
	[`apps/${name}/node_modules/vite/package.json`]: {
		name: 'vite',
		version: '8.0.0',
		type: 'module',
		bin: { vite: 'bin/vite.js' },
	},
	[`apps/${name}/node_modules/vite/bin/vite.js`]: fakeVite,
});

type Options = { ordersUrl?: string; delays?: Partial<Record<App, number>> };

const workspace = async ({ ordersUrl, delays = {} }: Options = {}) => {
	const ports: Record<App, number> = { shell: await freePort(), team: await freePort(), orders: await freePort() };
	const root = await createWorkspace({
		'mfe.json': {
			shell: { path: 'apps/shell', port: ports.shell },
			remotes: {
				team: { path: 'apps/team', port: ports.team },
				orders: { path: 'apps/orders', port: ports.orders, ...(ordersUrl ? { url: ordersUrl } : {}) },
			},
		},
		...appFiles('shell', ports.shell, delays.shell ?? 0),
		...appFiles('team', ports.team, delays.team ?? 0),
		...appFiles('orders', ports.orders, delays.orders ?? 0),
	});
	roots.push(root);
	return { root, ports };
};

const record = (root: string, app: App): ServerRecord =>
	JSON.parse(readFileSync(join(root, 'apps', app, 'fake-record.json'), 'utf8'));

const started = (root: string) => names.filter((app) => existsSync(join(root, 'apps', app, 'fake-record.json')));

const isAlive = (pid: number) => {
	try {
		process.kill(pid, 0);
		return true;
	} catch {
		return false;
	}
};

const alive = (root: string) => started(root).filter((app) => isAlive(record(root, app).pid));

const waitFor = async (condition: () => boolean, what: () => string, timeout = 10_000) => {
	const deadline = Date.now() + timeout;
	while (!condition()) {
		if (Date.now() > deadline) {
			throw new Error(`Timed out: ${what()}`);
		}
		await new Promise((resolve) => setTimeout(resolve, 25));
	}
};

const dev = (root: string, argv: string[] = [], onLine: (line: string) => void = () => undefined) => {
	const lines: string[] = [];
	let code: number | undefined;
	const collect = (text: string) => {
		for (const line of text.split('\n')) {
			lines.push(line);
			onLine(line);
		}
	};
	const exit = run(['dev', ...argv], { cwd: root, log: collect, error: collect }).then((value) => {
		code = value;
		return value;
	});
	const output = () => lines.join('\n');
	const opened = async () => {
		await waitFor(() => code !== undefined || lines.some((line) => line.startsWith('Open ')), output);
		if (code !== undefined) {
			throw new Error(`mfe dev exited with ${code}:\n${output()}`);
		}
	};
	return { lines, exit, output, opened };
};

const stop = async (port: number) => {
	await fetch(`http://localhost:${port}/stop`);
};

const listen = async <Value extends Server | NetServer>(server: Value, port = 0): Promise<number> => {
	servers.push(server);
	await new Promise<void>((resolve) => server.listen(port, 'localhost', resolve));
	const address = server.address();
	return typeof address === 'object' && address !== null ? address.port : 0;
};

afterEach(async () => {
	for (const child of children.splice(0)) {
		child.kill('SIGKILL');
	}
	for (const root of roots.splice(0)) {
		for (const app of alive(root)) {
			process.kill(record(root, app).pid, 'SIGKILL');
		}
	}
	for (const server of servers.splice(0)) {
		if ('closeAllConnections' in server) {
			server.closeAllConnections();
		}
		server.close();
	}
	await removeWorkspaces();
});

describe('mfe dev', { timeout: 30_000 }, () => {
	it('starts the shell and every remote with a path, in their folders, with MFE_LOCAL', async () => {
		const { root, ports } = await workspace();
		const session = dev(root);

		await session.opened();

		for (const app of ['team', 'orders'] as const) {
			expect(session.output()).toMatch(new RegExp(`^${app}\\s+local\\s+http://localhost:${ports[app]}$`, 'm'));
		}
		for (const app of names) {
			expect(record(root, app).cwd).toBe(join(root, 'apps', app));
			expect(record(root, app).mfeLocal).toBe('team,orders');
		}
		expect(session.lines).toContain(`Open http://localhost:${ports.shell}`);
		await waitFor(() => session.output().includes('serving team'), session.output);
		expect(session.output()).toMatch(/^\[team\].*serving team/m);
		await stop(ports.team);
		await session.exit;
	});

	it('prints a line for the shell like for every other app', async () => {
		const { root, ports } = await workspace();
		const session = dev(root);

		await session.opened();

		expect(session.output()).toMatch(new RegExp(`^shell\\s+local\\s+http://localhost:${ports.shell}$`, 'm'));
		await stop(ports.team);
		await session.exit;
	});

	it('says Open only once every local server answers', async () => {
		const { root, ports } = await workspace({ delays: { orders: 800 } });
		let readyAtOpen: boolean | undefined;
		const session = dev(root, [], (line) => {
			if (line.startsWith('Open ')) {
				readyAtOpen = names.every((app) => existsSync(join(root, 'apps', app, 'listening')));
			}
		});

		await session.opened();

		expect(readyAtOpen).toBe(true);
		await stop(ports.team);
		await session.exit;
	});

	it('starts only the named remotes and reports a reachable deployed one as ok', async () => {
		const requests: string[] = [];
		const url = `http://localhost:${await listen(
			createHttpServer((request, response) => {
				requests.push(request.url ?? '');
				response.end('{}');
			}),
		)}`;
		const { root, ports } = await workspace({ ordersUrl: url });
		const session = dev(root, ['team']);

		await session.opened();

		expect(started(root)).toEqual(['shell', 'team']);
		expect(record(root, 'shell').mfeLocal).toBe('team');
		expect(session.output()).toMatch(new RegExp(`^orders\\s+deployed\\s+${url}\\s+ok$`, 'm'));
		expect(requests).toContain('/mf-manifest.json');
		await stop(ports.team);
		await session.exit;
	});

	it.each<[string, () => Promise<number>]>([
		['refusing connections', freePort],
		['never answering', () => listen(createHttpServer(() => undefined))],
	])('warns about a deployed remote %s and keeps going', async (_, port) => {
		const url = `http://localhost:${await port()}`;
		const { root, ports } = await workspace({ ordersUrl: url });
		const session = dev(root, ['team']);

		await session.opened();

		expect(session.output()).toMatch(new RegExp(`^orders\\s+deployed\\s+${url}\\s+unreachable`, 'm'));
		expect(session.output()).toContain('mfe dev team orders');
		await stop(ports.team);
		await session.exit;
	});

	it.each(names)('refuses to start when the port of %s is used', async (app) => {
		const { root, ports } = await workspace();
		await listen(createServer(), ports[app]);

		const { code, output } = await runCli(['dev'], root);

		expect(code).toBe(1);
		expect(output).toContain(String(ports[app]));
		expect(output).toContain(app);
		expect(output).toContain('mfe.json');
		expect(output).not.toMatch(/^\s+at /m);
		expect(started(root)).toEqual([]);
	});

	it('refuses an unknown remote and lists the valid ones', async () => {
		const { root } = await workspace();

		const { code, output } = await runCli(['dev', 'ghost'], root);

		expect(code).toBe(1);
		expect(output).toContain('ghost');
		expect(output).toContain('team');
		expect(output).toContain('orders');
		expect(started(root)).toEqual([]);
	});

	it.each(['team', 'shell'] as const)('stops every server and exits 1 when %s stops', async (app) => {
		const { root, ports } = await workspace();
		const session = dev(root);
		await session.opened();

		await stop(ports[app]);

		await expect(session.exit).resolves.toBe(1);
		await waitFor(() => alive(root).length === 0, () => `alive: ${alive(root).join()}`);
	});

	it.each(['SIGTERM', 'SIGINT'] as const)('leaves no process behind on %s', async (signal) => {
		const { root, ports } = await workspace();
		const child = spawn(process.execPath, [binary, 'dev'], { cwd: root });
		children.push(child);
		let output = '';
		const collect = (chunk: Buffer) => {
			output += chunk.toString();
		};
		child.stdout.on('data', collect);
		child.stderr.on('data', collect);
		const closed = () => child.exitCode !== null || child.signalCode !== null;
		await waitFor(
			() => closed() || output.includes('Open '),
			() => output,
		);
		expect(closed(), output).toBe(false);
		expect(alive(root)).toEqual([...names]);

		child.kill(signal);

		await waitFor(closed, () => `still running after ${signal}: ${output}`);
		await waitFor(() => alive(root).length === 0, () => `alive: ${alive(root).join()}`);
		for (const app of names) {
			await listen(createServer(), ports[app]);
		}
	});
});
