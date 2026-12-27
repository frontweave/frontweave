import { connect } from 'node:net';
import { CliError } from '../errors.js';
import type { LocalApp } from './selectApps.js';

const LOOPBACK_HOSTS = ['127.0.0.1', '::1'];

const accepts = (host: string, port: number): Promise<boolean> =>
	new Promise<boolean>((resolve) => {
		const socket = connect({ host, port });
		const finish = (accepted: boolean): void => {
			socket.destroy();
			resolve(accepted);
		};
		socket.once('connect', () => finish(true));
		socket.once('error', () => finish(false));
	});

const isPortFree = async (port: number): Promise<boolean> =>
	!(await Promise.all(LOOPBACK_HOSTS.map((host) => accepts(host, port)))).includes(true);

const conflictMessage = ({ name, port }: LocalApp): string =>
	`Port ${port} needed by ${name} is already in use. Free the port or change the port of ${name} in mfe.json.`;

export const assertPortsFree = async (apps: readonly LocalApp[]): Promise<void> => {
	const free = await Promise.all(apps.map((app) => isPortFree(app.port)));
	const conflicts = apps.filter((_app, index) => free[index] === false);
	if (conflicts.length > 0) {
		throw new CliError(conflicts.map(conflictMessage).join('\n'));
	}
};
