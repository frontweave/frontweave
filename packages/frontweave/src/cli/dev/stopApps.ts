import type { RunningApp } from './startApp.js';

const STOP_GRACE_MS = 5000;

const isRunning = (app: RunningApp): boolean => app.child.exitCode === null && app.child.signalCode === null;

const resolvesWithin = (promise: Promise<unknown>, ms: number): Promise<boolean> =>
	new Promise<boolean>((resolve) => {
		const timer = setTimeout(() => resolve(false), ms);
		void promise.then(() => {
			clearTimeout(timer);
			resolve(true);
		});
	});

export const stopApps = async (apps: readonly RunningApp[]): Promise<void> => {
	const closed = Promise.all(apps.map((app) => app.closed));
	for (const app of apps.filter(isRunning)) {
		app.child.kill('SIGTERM');
	}
	if (!(await resolvesWithin(closed, STOP_GRACE_MS))) {
		for (const app of apps.filter(isRunning)) {
			app.child.kill('SIGKILL');
		}
		await closed;
	}
};
