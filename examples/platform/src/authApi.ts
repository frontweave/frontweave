import type { ApiClient } from './apiClient';
import type { Credentials, Organization, Role, SessionUser } from './types';

const TOKEN_LIFETIME_MINUTES = 30;

export type TokenPair = { accessToken: string; refreshToken: string };

export type Profile = { user: SessionUser; organization: Organization };

type MeResponse = {
	id: number;
	firstName: string;
	lastName: string;
	email: string;
	role: Role;
	company: { name: string; department: string };
};

export type AuthApi = {
	login(credentials: Credentials): Promise<TokenPair>;
	refresh(refreshToken: string): Promise<TokenPair>;
	fetchProfile(accessToken: string): Promise<Profile>;
};

const toProfile = ({ id, firstName, lastName, email, role, company }: MeResponse): Profile => ({
	user: { id, firstName, lastName, email, role },
	organization: { name: company.name, department: company.department },
});

export const createAuthApi = (client: ApiClient): AuthApi => ({
	login: ({ username, password }) =>
		client<TokenPair>('/auth/login', {
			method: 'POST',
			body: { username, password, expiresInMins: TOKEN_LIFETIME_MINUTES },
		}),
	refresh: (refreshToken) =>
		client<TokenPair>('/auth/refresh', {
			method: 'POST',
			body: { refreshToken, expiresInMins: TOKEN_LIFETIME_MINUTES },
		}),
	fetchProfile: async (accessToken) => toProfile(await client<MeResponse>('/auth/me', { token: accessToken })),
});
