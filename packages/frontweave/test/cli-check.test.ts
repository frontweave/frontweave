import { readFile, rm } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runCli } from './support/cli.js';
import { createWorkspace, freePort, installed, removeWorkspaces, writeFiles, type Files } from './support/workspace.js';

const react = { react: '19.1.0', 'react-dom': '19.1.0' };

const config = {
	shell: { path: 'apps/shell', port: 6100 },
	remotes: {
		orders: { path: 'apps/orders', port: 6101, url: 'http://localhost:6201' },
		team: { path: 'apps/team', port: 6102, url: 'http://localhost:6202' },
	},
};

const hostConfig = `import { mfeHost } from 'frontweave/vite';\nexport default { plugins: [mfeHost()] };\n`;

const remoteConfig = `import { mfeRemote } from 'frontweave/vite';\nexport default { plugins: [mfeRemote()] };\n`;

const appFiles = (app: string, dependencies: Record<string, string>, viteConfig: string): Files => ({
	[`apps/${app}/package.json`]: { name: `@acme/${app}`, dependencies, devDependencies: { vite: '8.0.0' } },
	[`apps/${app}/vite.config.ts`]: viteConfig,
	...installed(`apps/${app}`, 'vite', '8.0.0'),
	...Object.assign({}, ...Object.entries(dependencies).map(([name, version]) => installed(`apps/${app}`, name, version))),
});

const healthy = (): Files => ({
	'mfe.json': config,
	...appFiles('shell', react, hostConfig),
	...appFiles('orders', { vue: '3.5.0' }, remoteConfig),
	'apps/orders/src/App.ts': '',
	...appFiles('team', react, remoteConfig),
	'apps/team/src/App.tsx': '',
});

const check = async (changes: Files = {}, options = ['--offline']) => {
	const root = await createWorkspace({ ...healthy(), ...changes });
	return runCli(['check', ...options], root);
};

const problemsOf = (lines: string[], level: 'error' | 'warning', app: string) =>
	lines.filter((line) => line.startsWith(`${level} ${app}: `));

const problemLines = (lines: string[]) => lines.filter((line) => /^(error|warning) /.test(line));

const expectFixes = (lines: string[]) => {
	lines.forEach((line, index) => {
		if (/^(error|warning) /.test(line)) {
			expect(lines[index + 1]).toMatch(/^\s+fix: \S/);
		}
	});
};

const servers: Server[] = [];

beforeEach(() => {
	vi.stubEnv('MFE_ORDERS_URL', undefined);
	vi.stubEnv('MFE_TEAM_URL', undefined);
});

afterEach(async () => {
	vi.unstubAllEnvs();
	for (const server of servers.splice(0)) {
		server.closeAllConnections();
		server.close();
	}
	await removeWorkspaces();
});

describe('mfe check', () => {
	it('prints ok for every app of a healthy workspace', async () => {
		const { code, lines, output } = await check();

		expect(output).toContain('ok shell');
		expect(lines).toContain('ok orders');
		expect(lines).toContain('ok team');
		expect(problemLines(lines)).toEqual([]);
		expect(code).toBe(0);
	});

	it('fails without mfe.json', async () => {
		const root = await createWorkspace();

		const { code, output } = await runCli(['check', '--offline'], root);

		expect(code).toBe(1);
		expect(output).toContain('mfe.json');
	});

	it('fails on an invalid mfe.json', async () => {
		const { code, output } = await check({ 'mfe.json': { ...config, colour: 'red' } });

		expect(code).toBe(1);
		expect(output).toContain('colour');
	});

	it('reports a missing app folder', async () => {
		const root = await createWorkspace(healthy());
		await rm(join(root, 'apps/team'), { recursive: true });

		const { code, lines } = await runCli(['check', '--offline'], root);

		expect(problemsOf(lines, 'error', 'team').length).toBeGreaterThan(0);
		expect(lines).toContain('ok orders');
		expectFixes(lines);
		expect(code).toBe(1);
	});

	it('reports a missing default exposed file', async () => {
		const root = await createWorkspace(healthy());
		await rm(join(root, 'apps/orders/src/App.ts'));

		const { code, lines } = await runCli(['check', '--offline'], root);

		expect(problemsOf(lines, 'error', 'orders').join('\n')).toContain('App');
		expect(code).toBe(1);
	});

	it('reports a missing declared exposed file', async () => {
		const orders = { ...config.remotes.orders, exposes: { './Widget': './src/Widget.ts' } };

		const { code, lines } = await check({ 'mfe.json': { ...config, remotes: { ...config.remotes, orders } } });

		expect(problemsOf(lines, 'error', 'orders').join('\n')).toContain('Widget');
		expect(code).toBe(1);
	});

	it('warns about a remote without a deployed url and names the variable to set', async () => {
		const root = await createWorkspace(healthy());
		const config = JSON.parse(await readFile(join(root, 'mfe.json'), 'utf8')) as {
			remotes: Record<string, { url?: string }>;
		};
		delete config.remotes.orders?.url;
		await writeFiles(root, { 'mfe.json': config });

		const { code, lines } = await runCli(['check', '--offline'], root);

		expect(problemsOf(lines, 'warning', 'orders')).toHaveLength(1);
		expect(lines.join('\n')).toContain('MFE_ORDERS_URL');
		expectFixes(lines);
		expect(code).toBe(0);
	});

	it('reports dependencies that are not installed', async () => {
		const root = await createWorkspace(healthy());
		await rm(join(root, 'apps/orders/node_modules'), { recursive: true });

		const { code, lines } = await runCli(['check', '--offline'], root);

		expect(problemsOf(lines, 'error', 'orders').length).toBeGreaterThan(0);
		expectFixes(lines);
		expect(code).toBe(1);
	});

	it.each([
		['shell', 'mfeHost'],
		['orders', 'mfeRemote'],
	])('reports a %s vite config that does not call %s', async (app, call) => {
		const { code, lines } = await check({ [`apps/${app}/vite.config.ts`]: 'export default {};\n' });

		expect(problemsOf(lines, 'error', app).length).toBeGreaterThan(0);
		expect(lines.join('\n')).toContain(call);
		expectFixes(lines);
		expect(code).toBe(1);
	});

	it.each(['react', 'react-dom'])('reports a remote whose %s major differs from the shell', async (name) => {
		const { code, lines } = await check(installed('apps/team', name, '18.3.1'));

		expect(problemsOf(lines, 'error', 'team').join('\n')).toContain('react');
		expectFixes(lines);
		expect(code).toBe(1);
	});

	it('accepts another minor of the same react major', async () => {
		const { code, lines } = await check(installed('apps/team', 'react', '19.9.0'));

		expect(problemLines(lines)).toEqual([]);
		expect(code).toBe(0);
	});

	const angular = (plugin: string): Files => ({
		...appFiles('orders', { '@angular/core': '22.0.0' }, `import { mfeRemote } from 'frontweave/vite';\nexport default { plugins: [mfeRemote(), ${plugin}] };\n`),
	});

	it('reports an Angular app without externalizeStyles: false', async () => {
		const { code, lines } = await check(angular('angular()'));

		expect(problemsOf(lines, 'error', 'orders').join('\n')).toContain('externalizeStyles');
		expectFixes(lines);
		expect(code).toBe(1);
	});

	it('accepts an Angular app with externalizeStyles: false', async () => {
		const { code, lines } = await check(angular('angular({ externalizeStyles: false })'));

		expect(problemLines(lines)).toEqual([]);
		expect(code).toBe(0);
	});
});

describe('mfe check with Tailwind', () => {
	const prefixed = (prefix: string) =>
		`@import 'tailwindcss/theme.css' layer(theme) prefix(${prefix});\n@import 'tailwindcss/utilities.css' layer(utilities) prefix(${prefix});\n`;

	const styled = (orders: string, team: string): Files => ({
		...appFiles('orders', { vue: '3.5.0', tailwindcss: '4.0.0' }, remoteConfig),
		'apps/orders/src/styles/main.css': orders,
		...appFiles('team', { ...react, tailwindcss: '4.0.0' }, remoteConfig),
		'apps/team/src/tailwind.css': team,
	});

	it('accepts partial imports with distinct prefixes', async () => {
		const { code, lines } = await check(styled(prefixed('orders'), prefixed('team')));

		expect(problemLines(lines)).toEqual([]);
		expect(code).toBe(0);
	});

	it('reports a remote importing the whole of Tailwind', async () => {
		const { code, lines } = await check(styled(`@import 'tailwindcss' prefix(orders);\n`, prefixed('team')));

		expect(problemsOf(lines, 'error', 'orders')).toHaveLength(1);
		expectFixes(lines);
		expect(code).toBe(1);
	});

	it('reports a remote without prefix', async () => {
		const css = `@import 'tailwindcss/theme.css' layer(theme);\n@import 'tailwindcss/utilities.css' layer(utilities);\n`;

		const { code, lines } = await check(styled(css, prefixed('team')));

		expect(problemsOf(lines, 'error', 'orders').join('\n')).toContain('prefix');
		expect(problemsOf(lines, 'error', 'team')).toEqual([]);
		expectFixes(lines);
		expect(code).toBe(1);
	});

	it('reports two remotes with the same prefix', async () => {
		const { code, output } = await check(styled(prefixed('app'), prefixed('app')));

		expect(output).toMatch(/^error (orders|team): .*app/m);
		expect(code).toBe(1);
	});

	it('leaves the shell free to import the whole of Tailwind', async () => {
		const { code, lines } = await check({
			...appFiles('shell', { ...react, tailwindcss: '4.0.0' }, hostConfig),
			'apps/shell/src/tailwind.css': `@import 'tailwindcss';\n`,
		});

		expect(problemLines(lines)).toEqual([]);
		expect(code).toBe(0);
	});
});

describe('mfe check popups', () => {
	const popups = (app: 'orders' | 'team', library: string, source: string): Files => ({
		...appFiles(app, { [library]: '1.0.0' }, remoteConfig),
		[`apps/${app}/src/components/Root.ts`]: source,
	});

	it.each([
		['team', 'radix-ui', 'Portal.Provider'],
		['team', '@radix-ui/react-dialog', 'Portal.Provider'],
		['orders', 'reka-ui', 'ConfigProvider'],
	] as const)('warns about %s using %s without usePortalContainer', async (app, library, wrapper) => {
		const { code, lines } = await check(popups(app, library, ''));

		expect(problemsOf(lines, 'warning', app)).toHaveLength(1);
		const fix = lines[lines.findIndex((line) => line.startsWith(`warning ${app}: `)) + 1];
		expect(fix).toMatch(/^\s+fix: /);
		expect(fix).toContain(wrapper);
		expect(fix).toContain('usePortalContainer');
		expect(code).toBe(0);
	});

	it.each([
		['team', 'radix-ui'],
		['orders', 'reka-ui'],
	] as const)('accepts %s using %s with usePortalContainer', async (app, library) => {
		const source = `import { usePortalContainer } from 'frontweave/react';\n`;

		const { code, lines } = await check(popups(app, library, source));

		expect(problemLines(lines)).toEqual([]);
		expect(code).toBe(0);
	});
});

describe('mfe check of deployed remotes', () => {
	type Deployment = { exposes?: string[]; cors?: boolean | 'with origin'; status?: number };

	const serve = async (name: string, { exposes = ['App'], cors = true, status = 200 }: Deployment = {}) => {
		const requests: string[] = [];
		const server = createServer((request, response) => {
			requests.push(request.url ?? '');
			response.writeHead(status, {
				'content-type': 'application/json',
				...(cors === true || (cors === 'with origin' && request.headers.origin !== undefined) ? { 'access-control-allow-origin': '*' } : {}),
			});
			response.end(
				JSON.stringify({
					id: name,
					name,
					exposes: exposes.map((exposed) => ({ id: `${name}:${exposed}`, name: exposed, path: `./${exposed}` })),
				}),
			);
		});
		servers.push(server);
		await new Promise<void>((resolve) => server.listen(0, 'localhost', resolve));
		const address = server.address();
		const port = typeof address === 'object' && address !== null ? address.port : 0;
		return { url: `http://localhost:${port}`, requests };
	};

	const checkDeployed = async (orders: string, team: string, options: string[] = []) =>
		check(
			{
				'mfe.json': {
					...config,
					remotes: {
						orders: { ...config.remotes.orders, url: orders },
						team: { ...config.remotes.team, url: team },
					},
				},
			},
			options,
		);

	it('accepts manifests with the exposed names and CORS', async () => {
		const orders = await serve('orders');
		const team = await serve('team');

		const { code, lines } = await checkDeployed(orders.url, team.url);

		expect(problemLines(lines)).toEqual([]);
		expect(orders.requests).toContain('/mf-manifest.json');
		expect(code).toBe(0);
	});

	it.each<[string, Deployment]>([
		['lacks an exposed name', { exposes: ['Other'] }],
		['has no access-control-allow-origin', { cors: false }],
		['answers 404', { status: 404 }],
	])('warns when the deployed remote %s', async (_, deployment) => {
		const orders = await serve('orders', deployment);
		const team = await serve('team');

		const { code, lines } = await checkDeployed(orders.url, team.url);

		expect(problemsOf(lines, 'warning', 'orders').length).toBeGreaterThan(0);
		expect(problemsOf(lines, 'warning', 'team')).toEqual([]);
		expectFixes(lines);
		expect(code).toBe(0);
	});

	it('accepts a deployed remote that allows an origin only when the request has one', async () => {
		const orders = await serve('orders', { cors: 'with origin' });
		const team = await serve('team');

		const { lines } = await checkDeployed(orders.url, team.url);

		expect(problemLines(lines)).toEqual([]);
	});

	it('warns when the deployed remote is unreachable', async () => {
		const orders = `http://localhost:${await freePort()}`;
		const team = await serve('team');

		const { code, lines } = await checkDeployed(orders, team.url);

		expect(problemsOf(lines, 'warning', 'orders').length).toBeGreaterThan(0);
		expectFixes(lines);
		expect(code).toBe(0);
	});

	it('checks the url variable of a remote instead of its url', async () => {
		const stale = await serve('orders', { exposes: [] });
		const fresh = await serve('orders');
		const team = await serve('team');
		vi.stubEnv('MFE_ORDERS_URL', fresh.url);

		const { lines } = await checkDeployed(stale.url, team.url);

		expect(problemLines(lines)).toEqual([]);
		expect(fresh.requests).toContain('/mf-manifest.json');
		expect(stale.requests).toEqual([]);
	});

	it('requests nothing with --offline', async () => {
		const orders = await serve('orders', { exposes: [] });
		const team = await serve('team');

		const { code, lines } = await checkDeployed(orders.url, team.url, ['--offline']);

		expect(problemLines(lines)).toEqual([]);
		expect([...orders.requests, ...team.requests]).toEqual([]);
		expect(code).toBe(0);
	});
});

describe('mfe check with several problems', () => {
	it('reports all of them together', async () => {
		const root = await createWorkspace(healthy());
		await writeFiles(root, {
			'apps/shell/vite.config.ts': 'export default {};\n',
			...installed('apps/team', 'react', '18.0.0'),
		});
		await rm(join(root, 'apps/team/src/App.tsx'));
		await rm(join(root, 'apps/orders/node_modules'), { recursive: true });

		const { code, lines } = await runCli(['check', '--offline'], root);

		expect(problemsOf(lines, 'error', 'shell').length).toBeGreaterThanOrEqual(1);
		expect(problemsOf(lines, 'error', 'team').length).toBeGreaterThanOrEqual(2);
		expect(problemsOf(lines, 'error', 'orders').length).toBeGreaterThanOrEqual(1);
		expectFixes(lines);
		expect(code).toBe(1);
	});
});

describe('mfe usage', () => {
	it.each([[[]], [['--help']]])('prints the commands for %j', async (argv) => {
		const root = await createWorkspace(healthy());

		const { output } = await runCli(argv, root);

		expect(output).toContain('dev');
		expect(output).toContain('check');
		expect(output).toContain('add');
	});

	it('refuses an unknown command and lists the valid ones', async () => {
		const root = await createWorkspace(healthy());

		const { code, output } = await runCli(['deploy'], root);

		expect(code).toBe(1);
		expect(output).toContain('deploy');
		expect(output).toContain('check');
		expect(output).toContain('add');
	});

	it('refuses an unknown option and names the valid one, without stack', async () => {
		const root = await createWorkspace(healthy());

		const { code, output } = await runCli(['check', '--quick'], root);

		expect(code).toBe(1);
		expect(output).toContain('--quick');
		expect(output).toContain('--offline');
		expect(output).not.toMatch(/^\s+at /m);
	});
});
