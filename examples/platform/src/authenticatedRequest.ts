import { abortable } from './abortable';
import type { ApiClient } from './apiClient';
import { HttpError, isUnauthorized } from './httpError';
import type { SessionTokens } from './sessionTokens';
import type { RequestOptions, Session } from './types';

export const createAuthenticatedRequest = (client: ApiClient, tokens: SessionTokens): Session['request'] => {
	return async <T>(path: string, options: RequestOptions = {}): Promise<T> => {
		const startedIn = tokens.generation();
		const sentToken = tokens.accessToken();
		const send = (token: string | undefined): Promise<T> =>
			client<T>(`/auth${path}`, token === undefined ? options : { ...options, token });
		const assertSameSession = (): void => {
			if (!tokens.isCurrent(startedIn)) {
				throw new HttpError(401);
			}
		};

		try {
			return await send(sentToken);
		} catch (error) {
			if (!isUnauthorized(error)) {
				throw error;
			}
		}
		assertSameSession();
		if (tokens.accessToken() === sentToken) {
			await abortable(tokens.refresh(), options.signal);
		}
		assertSameSession();
		return send(tokens.accessToken());
	};
};
