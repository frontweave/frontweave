import { mkdir, mkdtemp, readdir, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';

export type Files = Record<string, string | object>;

const created: string[] = [];

export const writeFiles = async (root: string, files: Files): Promise<void> => {
	for (const [path, content] of Object.entries(files)) {
		const file = join(root, path);
		await mkdir(dirname(file), { recursive: true });
		await writeFile(file, typeof content === 'string' ? content : `${JSON.stringify(content, null, '\t')}\n`);
	}
};

export const createWorkspace = async (files: Files = {}): Promise<string> => {
	const root = await realpath(await mkdtemp(join(tmpdir(), 'frontweave-test-')));
	created.push(root);
	await writeFiles(root, files);
	return root;
};

export const removeWorkspaces = async (): Promise<void> => {
	await Promise.all(created.splice(0).map((root) => rm(root, { recursive: true, force: true })));
};

export const snapshot = async (root: string): Promise<Record<string, string>> => {
	const entries = await readdir(root, { recursive: true, withFileTypes: true });
	const contents = await Promise.all(
		entries.map(async (entry) => {
			const path = join(entry.parentPath, entry.name);
			return [relative(root, path), entry.isFile() ? await readFile(path, 'utf8') : ''] as const;
		}),
	);
	return Object.fromEntries(contents);
};

export const installed = (app: string, name: string, version: string): Files => ({
	[`${app}/node_modules/${name}/package.json`]: { name, version },
});

export const freePort = (): Promise<number> =>
	new Promise((resolve, reject) => {
		const server = createServer();
		server.once('error', reject);
		server.listen(0, 'localhost', () => {
			const address = server.address();
			const port = typeof address === 'object' && address !== null ? address.port : 0;
			server.close(() => {
				resolve(port);
			});
		});
	});
