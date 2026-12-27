import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { expect } from '@playwright/test';
import { appDirectory, appEnvironment, viteBinary } from './apps.js';
import type { AppName } from './apps.js';

export type DevServer = { stop(): Promise<void> };

const statusOf = (url: string) =>
	fetch(url, { signal: AbortSignal.timeout(2_000) }).then(
		(response) => response.status,
		() => 0,
	);

export const startDevServer = async (app: AppName, readyUrl: string, environment: NodeJS.ProcessEnv = {}): Promise<DevServer> => {
	expect(await statusOf(readyUrl), `${readyUrl} is already in use`).toBe(0);
	const child = spawn(process.execPath, [viteBinary(app)], {
		cwd: appDirectory(app),
		env: appEnvironment(environment),
		stdio: ['ignore', 'pipe', 'pipe'],
	});
	let output = '';
	const collect = (chunk: Buffer) => {
		output += chunk.toString();
	};
	child.stdout.on('data', collect);
	child.stderr.on('data', collect);
	const hasExited = () => child.exitCode !== null || child.signalCode !== null;

	const stop = async () => {
		if (hasExited()) {
			return;
		}
		const exited = once(child, 'exit');
		const forceKill = setTimeout(() => child.kill('SIGKILL'), 5_000);
		child.kill('SIGTERM');
		await exited;
		clearTimeout(forceKill);
	};

	try {
		await expect
			.poll(async () => (hasExited() ? 'exited' : await statusOf(readyUrl)), { timeout: 20_000 })
			.toBe(200);
	} catch (error) {
		await stop();
		throw new Error(`${app} dev server did not start:\n${output}`, { cause: error });
	}
	return { stop };
};
