import { createStore } from 'frontweave/store';
import { createApiClient } from './apiClient';
import { createAuthApi, type Profile } from './authApi';
import { createAuthenticatedRequest } from './authenticatedRequest';
import { isRefusal } from './httpError';
import { permissionsFor } from './permissions';
import { createSessionTokens } from './sessionTokens';
import { createRefreshTokenStorage, REFRESH_TOKEN_KEY, USER_ID_KEY } from './tokenStorage';
import type { Credentials, SessionController, SessionState } from './types';

type SessionOptions = { baseUrl?: string; storage?: Storage; fetch?: typeof fetch };

const DEFAULT_BASE_URL = 'https://dummyjson.com';

export const createSession = (options: SessionOptions = {}): SessionController => {
	const client = createApiClient(options.baseUrl ?? DEFAULT_BASE_URL, options.fetch);
	const authApi = createAuthApi(client);
	const storage = createRefreshTokenStorage(options.storage ?? window.localStorage);
	const state = createStore<SessionState>({ status: 'loading' });

	const publishAnonymous = (): void => {
		if (state.get().status !== 'anonymous') {
			state.set({ status: 'anonymous' });
		}
	};

	const publishAuthenticated = ({ user, organization }: Profile): void => {
		storage.writeUserId(user.id);
		state.set({ status: 'authenticated', user, organization, permissions: permissionsFor(user.role) });
	};

	const tokens = createSessionTokens({
		authApi,
		storage,
		onRefused: () => {
			if (state.get().status !== 'anonymous') {
				logout();
			}
		},
	});

	const logout = (): void => {
		tokens.forget();
		storage.clear();
		publishAnonymous();
	};

	const restore = async (): Promise<void> => {
		if (storage.read() === undefined) {
			publishAnonymous();
			return;
		}
		const startedIn = tokens.generation();
		try {
			await tokens.refresh();
			const accessToken = tokens.accessToken();
			if (!tokens.isCurrent(startedIn) || accessToken === undefined) {
				return;
			}
			const profile = await authApi.fetchProfile(accessToken);
			if (tokens.isCurrent(startedIn)) {
				publishAuthenticated(profile);
			}
		} catch (error) {
			if (!tokens.isCurrent(startedIn)) {
				return;
			}
			if (isRefusal(error)) {
				logout();
				return;
			}
			publishAnonymous();
			throw error;
		}
	};

	const login = async (credentials: Credentials): Promise<void> => {
		const startedIn = tokens.startGeneration();
		try {
			const pair = await authApi.login(credentials);
			if (!tokens.isCurrent(startedIn)) {
				return;
			}
			const profile = await authApi.fetchProfile(pair.accessToken);
			if (!tokens.isCurrent(startedIn)) {
				return;
			}
			tokens.adopt(pair);
			publishAuthenticated(profile);
		} catch (error) {
			if (tokens.isCurrent(startedIn)) {
				logout();
			}
			throw error;
		}
	};

	const isTokenRemoval = (event: StorageEvent): boolean =>
		event.key === null ? storage.read() === undefined : event.key === REFRESH_TOKEN_KEY && event.newValue === null;

	const isOtherUser = (event: StorageEvent): boolean => {
		if (event.key !== USER_ID_KEY || event.newValue === null) {
			return false;
		}
		const current = state.get();
		return current.status !== 'authenticated' || String(current.user.id) !== event.newValue;
	};

	const restoreOtherUser = (): void => {
		tokens.forget();
		state.set({ status: 'loading' });
		restore().catch((error: unknown) => {
			console.error(error);
		});
	};

	const onStorage = (event: StorageEvent): void => {
		if (isTokenRemoval(event)) {
			tokens.forget();
			publishAnonymous();
		} else if (isOtherUser(event)) {
			restoreOtherUser();
		}
	};

	window.addEventListener('storage', onStorage);

	return {
		state: { get: state.get, subscribe: state.subscribe },
		hasAccess: (permission) => {
			const current = state.get();
			return current.status === 'authenticated' && current.permissions.includes(permission);
		},
		request: createAuthenticatedRequest(client, tokens),
		restore,
		login,
		logout,
		dispose: () => {
			window.removeEventListener('storage', onStorage);
		},
	};
};
