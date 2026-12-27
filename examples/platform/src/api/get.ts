import type { Session } from '../types';

export const get = <T>(session: Session, path: string, signal: AbortSignal | undefined): Promise<T> =>
	session.request<T>(path, signal === undefined ? {} : { signal });
