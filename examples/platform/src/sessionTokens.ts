import type { AuthApi, TokenPair } from './authApi';
import { HttpError, isRefusal } from './httpError';
import type { RefreshTokenStorage } from './tokenStorage';

export type SessionTokens = {
	accessToken(): string | undefined;
	generation(): number;
	isCurrent(generation: number): boolean;
	startGeneration(): number;
	adopt(pair: TokenPair): void;
	forget(): void;
	refresh(): Promise<void>;
};

type SessionTokensOptions = {
	authApi: AuthApi;
	storage: RefreshTokenStorage;
	onRefused(): void;
};

export const createSessionTokens = ({ authApi, storage, onRefused }: SessionTokensOptions): SessionTokens => {
	let accessToken: string | undefined;
	let generation = 0;
	let pendingRefresh: Promise<void> | undefined;

	const isCurrent = (candidate: number): boolean => candidate === generation;

	const startGeneration = (): number => {
		generation += 1;
		pendingRefresh = undefined;
		return generation;
	};

	const adopt = (pair: TokenPair): void => {
		accessToken = pair.accessToken;
		storage.write(pair.refreshToken);
	};

	const refuse = (startedIn: number): never => {
		if (isCurrent(startedIn)) {
			onRefused();
		}
		throw new HttpError(401);
	};

	const requestPair = async (startedIn: number): Promise<TokenPair> => {
		const refreshToken = storage.read();
		if (refreshToken === undefined) {
			return refuse(startedIn);
		}
		try {
			return await authApi.refresh(refreshToken);
		} catch (error) {
			if (isRefusal(error)) {
				return refuse(startedIn);
			}
			throw error;
		}
	};

	const performRefresh = async (): Promise<void> => {
		const startedIn = generation;
		const pair = await requestPair(startedIn);
		if (!isCurrent(startedIn)) {
			throw new HttpError(401);
		}
		adopt(pair);
	};

	const refresh = (): Promise<void> => {
		if (pendingRefresh !== undefined) {
			return pendingRefresh;
		}
		const started = performRefresh().finally(() => {
			if (pendingRefresh === started) {
				pendingRefresh = undefined;
			}
		});
		pendingRefresh = started;
		return started;
	};

	return {
		accessToken: () => accessToken,
		generation: () => generation,
		isCurrent,
		startGeneration,
		adopt,
		forget: () => {
			startGeneration();
			accessToken = undefined;
		},
		refresh,
	};
};
