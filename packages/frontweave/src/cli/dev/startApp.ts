import { spawn, type ChildProcess } from 'node:child_process';
import type { Readable } from 'node:stream';
import { createInterface } from 'node:readline';
import type { CliIo } from '../io.js';
import type { LocalApp } from './selectApps.js';

export type RunningApp = { name: string; child: ChildProcess; closed: Promise<number> };

const prefixed = (name: string, line: string): string => `[${name}] ${line}`;

const pipeLines = (stream: Readable, write: (line: string) => void): void => {
	createInterface({ input: stream }).on('line', write);
};

export const startApp = (app: LocalApp, entry: string, env: NodeJS.ProcessEnv, io: CliIo): RunningApp => {
	const child = spawn(process.execPath, [entry], {
		cwd: app.directory,
		env,
		stdio: ['ignore', 'pipe', 'pipe'],
	});
	pipeLines(child.stdout, (line) => io.log(prefixed(app.name, line)));
	pipeLines(child.stderr, (line) => io.error(prefixed(app.name, line)));
	child.on('error', (error) => io.error(prefixed(app.name, error.message)));
	const closed = new Promise<number>((resolve) => {
		child.once('close', (code) => resolve(code ?? 1));
	});
	return { name: app.name, child, closed };
};
