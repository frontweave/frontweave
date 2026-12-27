import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createWorkspace } from '../src/createWorkspace.js';

let parent = '';

const create = async (argv: string[], userAgent = 'npm/11.0.0 node/v22.0.0') => {
	const lines: string[] = [];
	const errors: string[] = [];
	const io = {
		cwd: parent,
		userAgent,
		log: (line: string) => void lines.push(line),
		error: (line: string) => void errors.push(line),
	};
	const code = await createWorkspace(argv, io, '1.2.3');
	return { code, output: lines.join('\n'), errors: errors.join('\n') };
};

const manifest = async (path: string): Promise<Record<string, unknown>> =>
	JSON.parse(await readFile(join(parent, path, 'package.json'), 'utf8')) as Record<string, unknown>;

beforeEach(async () => {
	parent = await mkdtemp(join(tmpdir(), 'create-frontweave-'));
});

afterEach(() => rm(parent, { recursive: true, force: true }));

describe('create-frontweave', () => {
	it('creates a workspace that depends on the given frontweave version', async () => {
		const { code, output } = await create(['my-app']);

		expect(code).toBe(0);
		expect(output).toContain('cd my-app');
		expect(await manifest('my-app')).toMatchObject({ devDependencies: { frontweave: '1.2.3' } });
		expect(await manifest('my-app/apps/shell')).toMatchObject({ dependencies: { frontweave: '1.2.3' } });
		expect(await manifest('my-app/packages/platform')).toMatchObject({ dependencies: { frontweave: '1.2.3' } });
	});

	it('uses the package manager that runs it', async () => {
		const { output } = await create(['my-app'], 'pnpm/10.4.0 npm/? node/v22.0.0');

		expect(output).toContain('pnpm install');
		expect(await readdir(join(parent, 'my-app'))).toContain('pnpm-workspace.yaml');
	});

	it('prints the usage and creates nothing without a folder', async () => {
		const { code, errors } = await create([]);

		expect(code).toBe(1);
		expect(errors).toContain('npm create frontweave');
		expect(await readdir(parent)).toEqual([]);
	});

	it('prints the usage with --help', async () => {
		const { code, output } = await create(['--help']);

		expect(code).toBe(0);
		expect(output).toContain('npm create frontweave');
		expect(await readdir(parent)).toEqual([]);
	});

	it('refuses a folder that already has files', async () => {
		await create(['my-app']);
		const { code, errors } = await create(['my-app']);

		expect(code).toBe(1);
		expect(errors).toContain('my-app');
	});
});
