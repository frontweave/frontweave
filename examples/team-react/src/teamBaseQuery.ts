import type { BaseQueryFn } from '@reduxjs/toolkit/query';
import type { Platform, RequestOptions } from '@demo/platform';

export type TeamRequest = Omit<RequestOptions, 'signal'> & { path: string };

export type TeamQueryError = { status?: number };

export type TeamExtra = { platform: Platform };

const toQueryError = (error: unknown): TeamQueryError =>
	typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number'
		? { status: error.status }
		: {};

export const teamBaseQuery: BaseQueryFn<TeamRequest, unknown, TeamQueryError> = async (
	{ path, ...options },
	{ extra, signal },
) => {
	const { platform } = extra as TeamExtra;
	try {
		return { data: await platform.session.request(path, { ...options, signal }) };
	} catch (error) {
		return { error: toQueryError(error) };
	}
};
