import type { CliIo } from '../io.js';
import type { RunningApp } from './startApp.js';
import { stopApps } from './stopApps.js';
import { waitUntilAnswering } from './waitForUrls.js';

const READY_TIMEOUT_MS = 60_000;

type Outcome = 'ready' | 'timeout' | 'exited' | 'interrupted';

type StopSignal = { outcome: Promise<Outcome>; dispose: () => void };

const onStopSignal = (): StopSignal => {
	let resolveOutcome: (outcome: Outcome) => void = () => undefined;
	const outcome = new Promise<Outcome>((resolve) => {
		resolveOutcome = resolve;
	});
	const interrupt = (): void => resolveOutcome('interrupted');
	process.on('SIGINT', interrupt);
	process.on('SIGTERM', interrupt);
	return {
		outcome,
		dispose: () => {
			process.off('SIGINT', interrupt);
			process.off('SIGTERM', interrupt);
		},
	};
};

const exitCodeOf = (outcome: Outcome, io: CliIo): number => {
	if (outcome === 'interrupted') {
		return 0;
	}
	if (outcome === 'timeout') {
		io.error(`The servers did not answer within ${READY_TIMEOUT_MS / 1000} seconds. Stopping all apps.`);
	}
	if (outcome === 'exited') {
		io.error('An app stopped. Stopping all apps.');
	}
	return 1;
};

export const superviseApps = async (
	apps: readonly RunningApp[],
	readyUrls: readonly string[],
	openUrl: string,
	io: CliIo,
): Promise<number> => {
	const readiness = new AbortController();
	const stop = onStopSignal();
	const exited: Promise<Outcome> = Promise.race(apps.map((app) => app.closed)).then((): Outcome => 'exited');
	const ready = waitUntilAnswering(readyUrls, READY_TIMEOUT_MS, readiness.signal).then(
		(answered): Outcome => (answered ? 'ready' : 'timeout'),
	);
	let outcome = await Promise.race([ready, exited, stop.outcome]);
	if (outcome === 'ready') {
		io.log(`Open ${openUrl}`);
		outcome = await Promise.race([exited, stop.outcome]);
	}
	readiness.abort();
	await stopApps(apps);
	stop.dispose();
	return exitCodeOf(outcome, io);
};
