import { useEffect, useState } from 'react';
import { isNotFound } from '@demo/platform';

export type ResourceOutcome<T> =
	| { status: 'loading' }
	| { status: 'ready'; data: T }
	| { status: 'notFound' }
	| { status: 'failed' };

export type Resource<T> = ResourceOutcome<T> & { retry: () => void };

type Settlement<T> = { key: string; outcome: ResourceOutcome<T> };

const toFailure = <T,>(error: unknown): ResourceOutcome<T> =>
	isNotFound(error) ? { status: 'notFound' } : { status: 'failed' };

export const useResource = <T,>(key: string, load: (signal: AbortSignal) => Promise<T>): Resource<T> => {
	const [attempt, setAttempt] = useState(0);
	const [settlement, setSettlement] = useState<Settlement<T>>();
	const requestKey = `${key}#${attempt}`;

	useEffect(() => {
		const controller = new AbortController();
		const settle = (outcome: ResourceOutcome<T>): void => {
			if (!controller.signal.aborted) {
				setSettlement({ key: requestKey, outcome });
			}
		};
		void load(controller.signal).then(
			(data) => settle({ status: 'ready', data }),
			(error: unknown) => settle(toFailure<T>(error)),
		);
		return () => controller.abort();
	}, [load, requestKey]);

	const outcome: ResourceOutcome<T> = settlement?.key === requestKey ? settlement.outcome : { status: 'loading' };
	return { ...outcome, retry: () => setAttempt((value) => value + 1) };
};
