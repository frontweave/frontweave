export const REFRESH_TOKEN_KEY = 'frontweave:refresh-token';
export const USER_ID_KEY = 'frontweave:user-id';

export type RefreshTokenStorage = {
	read(): string | undefined;
	write(token: string): void;
	writeUserId(userId: number): void;
	clear(): void;
};

export const createRefreshTokenStorage = (storage: Storage): RefreshTokenStorage => ({
	read: () => storage.getItem(REFRESH_TOKEN_KEY) ?? undefined,
	write: (token) => {
		storage.setItem(REFRESH_TOKEN_KEY, token);
	},
	writeUserId: (userId) => {
		storage.setItem(USER_ID_KEY, String(userId));
	},
	clear: () => {
		storage.removeItem(REFRESH_TOKEN_KEY);
		storage.removeItem(USER_ID_KEY);
	},
});
