import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import { extname, resolve, sep } from 'node:path';

const contentTypes: Record<string, string> = {
	'.css': 'text/css; charset=utf-8',
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.map': 'application/json; charset=utf-8',
	'.mjs': 'text/javascript; charset=utf-8',
	'.png': 'image/png',
	'.svg': 'image/svg+xml',
	'.woff2': 'font/woff2',
};

export type ServedRequest = { path: string; status: number };

export type StaticServer = {
	requests: ServedRequest[];
	start(): Promise<void>;
	stop(): Promise<void>;
	swapRoot(root: string): void;
};

const fileWithin = (root: string, path: string) => {
	const file = resolve(root, `.${path === '/' ? '/index.html' : path}`);
	return file.startsWith(resolve(root) + sep) ? file : undefined;
};

const pathOf = (url: string) => {
	try {
		return decodeURIComponent(new URL(url, 'http://localhost').pathname);
	} catch {
		return undefined;
	}
};

export type StaticServerOptions = { spaFallback?: boolean };

export const createStaticServer = (port: number, initialRoot: string, options: StaticServerOptions = {}): StaticServer => {
	let root = initialRoot;
	let server: Server | undefined;
	const requests: ServedRequest[] = [];

	const resolveFile = async (path: string) => {
		const file = fileWithin(root, path);
		const body = file === undefined ? undefined : await readFile(file).catch(() => undefined);
		if (body !== undefined || !options.spaFallback || extname(path) !== '') {
			return { file, body };
		}
		const index = resolve(root, 'index.html');
		return { file: index, body: await readFile(index).catch(() => undefined) };
	};

	const respond = async (request: IncomingMessage, response: ServerResponse) => {
		const path = pathOf(request.url ?? '/');
		const { file, body } = path === undefined ? { file: undefined, body: undefined } : await resolveFile(path);
		const status = body === undefined ? 404 : 200;
		requests.push({ path: path ?? '', status });
		response.writeHead(status, {
			'Access-Control-Allow-Origin': '*',
			'Cache-Control': 'no-store',
			'Content-Type': (body && file && contentTypes[extname(file)]) || 'application/octet-stream',
		});
		response.end(body);
	};

	return {
		requests,
		start: () =>
			new Promise((onStarted, onError) => {
				const created = createServer((request, response) => void respond(request, response));
				created.once('error', onError);
				created.listen(port, () => {
					server = created;
					onStarted();
				});
			}),
		stop: () =>
			new Promise((onStopped) => {
				if (!server) {
					onStopped();
					return;
				}
				server.close(() => onStopped());
				server.closeAllConnections();
				server = undefined;
			}),
		swapRoot: (nextRoot) => {
			root = nextRoot;
		},
	};
};
