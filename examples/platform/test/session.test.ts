import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSession, HttpError, toSession } from '../src/index';
import type { Permission, Role, SessionController, SessionState } from '../src/index';
import { FakeApi } from './support/fake-api';
import { BASE_URL, createHarness, CREDENTIALS, loggedIn, REFRESH_KEY, settle, USER_KEY } from './support/harness';
import { MemoryStorage } from './support/memory-storage';

const status = (controller: SessionController) => controller.state.get().status;

const recordStatuses = (controller: SessionController) => {
	const seen: SessionState['status'][] = [];
	controller.state.subscribe(() => seen.push(status(controller)));
	return seen;
};

const quietly = (pending: Promise<unknown>) => pending.catch(() => undefined);

const announceStorageChange = (storage: Storage, key: string, newValue: string | null) => {
	const event = new StorageEvent('storage', { key, newValue });
	Object.defineProperty(event, 'storageArea', { value: storage });
	window.dispatchEvent(event);
};

const fivePaths = [1, 2, 3, 4, 5].map((id) => `/carts/${id}`);

const dataRequests = (api: FakeApi) => api.requests.filter((request) => request.path.startsWith('/auth/carts/'));

afterEach(() => {
	localStorage.clear();
	sessionStorage.clear();
});

describe('login', () => {
	it('posts the credentials, reads the profile with the bearer token and becomes authenticated', async () => {
		const { api, controller } = createHarness();
		const seen = recordStatuses(controller);

		await controller.login(CREDENTIALS);

		expect(api.requests.map(({ method, href }) => [method, href])).toEqual([
			['POST', `${BASE_URL}/auth/login`],
			['GET', `${BASE_URL}/auth/me`],
		]);
		expect(api.requests[0]?.body).toEqual({ ...CREDENTIALS, expiresInMins: 30 });
		expect(api.requests[1]?.authorization).toBe(`Bearer ${api.accessTokens[0]}`);
		expect(controller.state.get()).toMatchObject({
			status: 'authenticated',
			user: { id: 1, firstName: 'Emily', lastName: 'Johnson', email: 'emily@example.com', role: 'admin' },
			organization: { name: 'Dooley', department: 'Engineering' },
		});
		expect(seen.at(-1)).toBe('authenticated');
	});

	it('uses https://dummyjson.com by default', async () => {
		const api = new FakeApi();
		const controller = createSession({ storage: new MemoryStorage(), fetch: api.fetch });

		await controller.login(CREDENTIALS);

		expect(api.requests[0]?.href).toBe('https://dummyjson.com/auth/login');
		controller.dispose();
	});

	it('throws HttpError and stays anonymous when the credentials are refused', async () => {
		const { storage, controller } = createHarness();

		const failure = await controller.login({ username: 'emilys', password: 'wrong' }).catch((error: unknown) => error);

		expect(failure).toBeInstanceOf(HttpError);
		expect(failure).toMatchObject({ status: 400 });
		expect(status(controller)).toBe('anonymous');
		expect(storage.getItem(REFRESH_KEY)).toBeNull();
	});

	it('throws HttpError and stays anonymous when the profile cannot be read', async () => {
		const { api, controller } = createHarness();
		api.respondWith('/auth/me', 500);

		const failure = await controller.login(CREDENTIALS).catch((error: unknown) => error);

		expect(failure).toBeInstanceOf(HttpError);
		expect(failure).toMatchObject({ status: 500 });
		expect(status(controller)).toBe('anonymous');
	});
});

describe('token storage', () => {
	it('never stores the access token', async () => {
		const { api, storage, controller } = await loggedIn();
		api.expireAccessTokens();
		await controller.request('/carts/1');

		expect(api.accessTokens).toHaveLength(2);
		expect(storage.getItem(REFRESH_KEY)).toMatch(/^refresh-secret-/);
		expect(storage.writes.every(([key]) => key === REFRESH_KEY || key === USER_KEY)).toBe(true);
		expect(storage.writes.some(([, value]) => value.includes('access-secret'))).toBe(false);
		expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain('access-secret');
		expect(document.cookie).not.toContain('access-secret');
	});

	it('stores the user id only once the profile is known', async () => {
		const { api, storage, controller } = createHarness();
		const release = api.hold('/auth/me');

		const pending = controller.login(CREDENTIALS);
		await vi.waitFor(() => expect(api.to('/auth/me')).toHaveLength(1));
		expect(storage.getItem(USER_KEY)).toBeNull();
		release();
		await pending;

		expect(storage.getItem(USER_KEY)).toBe('1');
	});

	it('uses localStorage when no storage is given', async () => {
		const api = new FakeApi();
		const controller = createSession({ baseUrl: BASE_URL, fetch: api.fetch });

		await controller.login(CREDENTIALS);

		expect(localStorage.getItem(REFRESH_KEY)).toMatch(/^refresh-secret-/);
		expect(JSON.stringify({ ...localStorage })).not.toContain('access-secret');
		controller.dispose();
	});
});

describe('restore', () => {
	const stored = () => {
		const api = new FakeApi();
		const storage = new MemoryStorage();
		const refreshToken = api.grantRefreshToken();
		storage.setItem(REFRESH_KEY, refreshToken);
		return { ...createHarness(api, storage), refreshToken };
	};

	it('starts in the loading state', () => {
		expect(createHarness().controller.state.get()).toEqual({ status: 'loading' });
	});

	it('becomes anonymous without any request when no refresh token is stored', async () => {
		const { api, controller } = createHarness();

		await controller.restore();

		expect(controller.state.get()).toEqual({ status: 'anonymous' });
		expect(api.requests).toHaveLength(0);
	});

	it('exchanges the stored refresh token for a new pair and reads the profile', async () => {
		const { api, storage, controller, refreshToken } = stored();

		await controller.restore();

		expect(api.requests.map(({ method, path }) => [method, path])).toEqual([
			['POST', '/auth/refresh'],
			['GET', '/auth/me'],
		]);
		expect(api.requests[0]?.body).toEqual({ refreshToken, expiresInMins: 30 });
		expect(api.requests[1]?.authorization).toBe(`Bearer ${api.accessTokens[0]}`);
		expect(storage.getItem(REFRESH_KEY)).not.toBe(refreshToken);
		expect(storage.getItem(REFRESH_KEY)).toMatch(/^refresh-secret-/);
		expect(status(controller)).toBe('authenticated');
	});

	it.each([400, 401, 403])('removes the token and becomes anonymous when the refresh is refused with %i', async (refusal) => {
		const { api, storage, controller } = stored();
		api.respondWith('/auth/refresh', refusal);

		await controller.restore();

		expect(status(controller)).toBe('anonymous');
		expect(storage.getItem(REFRESH_KEY)).toBeNull();
	});

	it('rejects, ends anonymous and keeps the token when the refresh fails on the network', async () => {
		const { api, storage, controller, refreshToken } = stored();
		api.disconnect('/auth/refresh');

		await expect(controller.restore()).rejects.toThrow();

		expect(status(controller)).toBe('anonymous');
		expect(storage.getItem(REFRESH_KEY)).toBe(refreshToken);
	});

	it.each([500, 503])('rejects, ends anonymous and keeps the token when the refresh answers %i', async (code) => {
		const { api, storage, controller, refreshToken } = stored();
		api.respondWith('/auth/refresh', code);

		await expect(controller.restore()).rejects.toThrow();

		expect(status(controller)).toBe('anonymous');
		expect(storage.getItem(REFRESH_KEY)).toBe(refreshToken);
	});

	it('rejects, ends anonymous and keeps a refresh token when the profile answers 500', async () => {
		const { api, storage, controller } = stored();
		api.respondWith('/auth/me', 500);

		await expect(controller.restore()).rejects.toThrow();

		expect(status(controller)).toBe('anonymous');
		expect(storage.getItem(REFRESH_KEY)).toMatch(/^refresh-secret-/);
	});
});

describe('request', () => {
	it('calls the path under /auth with the bearer token and returns the body', async () => {
		const { api, controller } = await loggedIn();

		const body = await controller.request('/carts/1');

		expect(body).toEqual({ path: '/auth/carts/1', query: '' });
		expect(api.requests.at(-1)?.href).toBe(`${BASE_URL}/auth/carts/1`);
		expect(api.requests.at(-1)?.authorization).toBe(`Bearer ${api.accessTokens[0]}`);
	});

	it('shares one refresh between five concurrent 401 and replays all five', async () => {
		const { api, controller } = await loggedIn();
		api.expireAccessTokens();
		const release = api.hold('/auth/refresh');

		const pending = Promise.all(fivePaths.map((path) => controller.request(path)));
		await vi.waitFor(() => expect(dataRequests(api)).toHaveLength(5));
		await settle();
		release();
		const bodies = await pending;

		expect(bodies).toEqual(fivePaths.map((path) => ({ path: `/auth${path}`, query: '' })));
		expect(api.to('/auth/refresh')).toHaveLength(1);
		expect(dataRequests(api)).toHaveLength(10);
		expect(dataRequests(api).slice(5).map((request) => request.authorization)).toEqual(Array(5).fill(`Bearer ${api.accessTokens[1]}`));
	});

	it('replays only once when the replay is refused with 401 again', async () => {
		const { api, controller } = await loggedIn();
		api.respondWith('/auth/carts/1', 401);

		await expect(controller.request('/carts/1')).rejects.toMatchObject({ status: 401 });

		expect(api.to('/auth/carts/1')).toHaveLength(2);
		expect(api.to('/auth/refresh')).toHaveLength(1);
	});

	it('replays a PUT with the same method and body', async () => {
		const { api, controller } = await loggedIn();
		api.expireAccessTokens();

		await controller.request('/users/1', { method: 'PUT', body: { firstName: 'Noor' } });

		expect(api.to('/auth/users/1').map(({ method, body }) => [method, body])).toEqual([
			['PUT', { firstName: 'Noor' }],
			['PUT', { firstName: 'Noor' }],
		]);
	});

	it('logs out and rejects every waiting request with HttpError 401 when the refresh is refused', async () => {
		const { api, storage, controller } = await loggedIn();
		api.expireAccessTokens();
		api.respondWith('/auth/refresh', 403);
		const release = api.hold('/auth/refresh');

		const pending = Promise.allSettled(fivePaths.map((path) => controller.request(path)));
		await vi.waitFor(() => expect(dataRequests(api)).toHaveLength(5));
		await settle();
		release();
		const results = await pending;

		for (const result of results) {
			expect(result.status).toBe('rejected');
			const reason: unknown = result.status === 'rejected' ? result.reason : undefined;
			expect(reason).toBeInstanceOf(HttpError);
			expect(reason).toMatchObject({ status: 401 });
		}
		expect(api.to('/auth/refresh')).toHaveLength(1);
		expect(dataRequests(api)).toHaveLength(5);
		expect(status(controller)).toBe('anonymous');
		expect(storage.getItem(REFRESH_KEY)).toBeNull();
	});

	it('rejects without logging out when the refresh fails on the network, and recovers later', async () => {
		const { api, storage, controller } = await loggedIn();
		const refreshToken = storage.getItem(REFRESH_KEY);
		api.expireAccessTokens();
		api.disconnect('/auth/refresh');

		await expect(controller.request('/carts/1')).rejects.toThrow();

		expect(status(controller)).toBe('authenticated');
		expect(storage.getItem(REFRESH_KEY)).toBe(refreshToken);

		api.reconnect('/auth/refresh');

		await expect(controller.request('/carts/1')).resolves.toMatchObject({ path: '/auth/carts/1' });
	});

	it.each([403, 404, 500])('rejects with HttpError %i without refreshing or logging out', async (code) => {
		const { api, controller } = await loggedIn();
		api.respondWith('/auth/carts/1', code);

		const failure = await controller.request('/carts/1').catch((error: unknown) => error);

		expect(failure).toBeInstanceOf(HttpError);
		expect(failure).toMatchObject({ status: code });
		expect(api.to('/auth/refresh')).toHaveLength(0);
		expect(status(controller)).toBe('authenticated');
	});

	it('aborts a request in flight', async () => {
		const { api, controller } = await loggedIn();
		api.hold('/auth/carts/1');
		const abort = new AbortController();

		const pending = controller.request('/carts/1', { signal: abort.signal });
		abort.abort();

		await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
	});

	it('rejects a request whose signal is already aborted', async () => {
		const { controller } = await loggedIn();

		const pending = controller.request('/carts/1', { signal: AbortSignal.abort() });

		await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
		expect(status(controller)).toBe('authenticated');
	});

	it('aborts one waiting request while the shared refresh continues for the others', async () => {
		const { api, controller } = await loggedIn();
		api.expireAccessTokens();
		const release = api.hold('/auth/refresh');
		const abort = new AbortController();

		const aborted = controller.request('/carts/1', { signal: abort.signal });
		const kept = controller.request('/carts/2');
		await vi.waitFor(() => expect(dataRequests(api)).toHaveLength(2));
		await settle();
		abort.abort();

		await expect(aborted).rejects.toMatchObject({ name: 'AbortError' });
		release();
		await expect(kept).resolves.toMatchObject({ path: '/auth/carts/2' });
		expect(api.to('/auth/refresh')).toHaveLength(1);
		expect(api.to('/auth/carts/1')).toHaveLength(1);
		expect(status(controller)).toBe('authenticated');
	});
});

describe('logout', () => {
	it('clears both tokens and becomes anonymous', async () => {
		const { api, storage, controller } = await loggedIn();

		controller.logout();

		expect(controller.state.get()).toEqual({ status: 'anonymous' });
		expect(storage.getItem(REFRESH_KEY)).toBeNull();
		await expect(controller.request('/carts/1')).rejects.toMatchObject({ status: 401 });
		expect(api.to('/auth/carts/1').map((request) => request.authorization)).not.toContain(`Bearer ${api.accessTokens[0]}`);
		expect(api.to('/auth/refresh')).toHaveLength(0);
	});

	it.each(['/auth/login', '/auth/me'])('ignores the %s answer of a login that arrives after logout', async (path) => {
		const { api, storage, controller } = createHarness();
		const release = api.hold(path);
		const seen = recordStatuses(controller);

		const pending = quietly(controller.login(CREDENTIALS));
		await vi.waitFor(() => expect(api.to(path)).toHaveLength(1));
		controller.logout();
		release();
		await pending;
		await settle();

		expect(status(controller)).toBe('anonymous');
		expect(seen).not.toContain('authenticated');
		expect(storage.getItem(REFRESH_KEY)).toBeNull();
	});

	it.each(['/auth/refresh', '/auth/me'])('ignores the %s answer of a restore that arrives after logout', async (path) => {
		const api = new FakeApi();
		const storage = new MemoryStorage();
		storage.setItem(REFRESH_KEY, api.grantRefreshToken());
		const { controller } = createHarness(api, storage);
		const release = api.hold(path);
		const seen = recordStatuses(controller);

		const pending = quietly(controller.restore());
		await vi.waitFor(() => expect(api.to(path)).toHaveLength(1));
		controller.logout();
		release();
		await pending;
		await settle();

		expect(status(controller)).toBe('anonymous');
		expect(seen).not.toContain('authenticated');
		expect(storage.getItem(REFRESH_KEY)).toBeNull();
	});

	it('ignores a request refresh that answers after logout', async () => {
		const { api, storage, controller } = await loggedIn();
		api.expireAccessTokens();
		const release = api.hold('/auth/refresh');

		const pending = quietly(controller.request('/carts/1'));
		await vi.waitFor(() => expect(api.to('/auth/refresh')).toHaveLength(1));
		controller.logout();
		release();
		await pending;
		await settle();

		expect(status(controller)).toBe('anonymous');
		expect(storage.getItem(REFRESH_KEY)).toBeNull();
		const sent = api.to('/auth/carts/1').map((request) => request.authorization);
		expect(sent).toEqual([`Bearer ${api.accessTokens[0]}`]);
	});
});

describe('multiple tabs', () => {
	it('becomes anonymous when another tab removes the refresh token', async () => {
		const { storage, controller } = await loggedIn();
		const seen = recordStatuses(controller);

		storage.removeItem(REFRESH_KEY);
		announceStorageChange(storage, REFRESH_KEY, null);

		expect(status(controller)).toBe('anonymous');
		expect(seen).toEqual(['anonymous']);
		expect(controller.hasAccess('billing.read')).toBe(false);
	});

	it.each<[string, string, string | null]>([
		['another key is removed', 'theme', null],
		['another tab rotates the refresh token', REFRESH_KEY, 'rotated'],
	])('stays authenticated when %s', async (_, key, newValue) => {
		const { storage, controller } = await loggedIn();

		announceStorageChange(storage, key, newValue);

		expect(status(controller)).toBe('authenticated');
	});

	const logInFromAnotherTab = (api: FakeApi, storage: Storage, userId: number) => {
		api.userId = userId;
		const refreshToken = api.grantRefreshToken();
		storage.setItem(REFRESH_KEY, refreshToken);
		storage.setItem(USER_KEY, String(userId));
		announceStorageChange(storage, USER_KEY, String(userId));
		return refreshToken;
	};

	it('goes to loading and reloads the session when another tab logs in as a different user', async () => {
		const { api, storage, controller } = await loggedIn();
		const seen = recordStatuses(controller);

		const refreshToken = logInFromAnotherTab(api, storage, 2);
		await vi.waitFor(() => expect(status(controller)).toBe('authenticated'));
		await vi.waitFor(() => expect(controller.state.get()).toMatchObject({ user: { id: 2 } }));
		await controller.request('/carts/1');

		expect(seen).toEqual(['loading', 'authenticated']);
		expect(api.to('/auth/refresh').map((request) => request.body)).toEqual([{ refreshToken, expiresInMins: 30 }]);
		expect(api.to('/auth/carts/1').map((request) => request.authorization)).toEqual([`Bearer ${api.accessTokens.at(-1)}`]);
		expect(storage.getItem(USER_KEY)).toBe('2');
	});

	it('does nothing when another tab logs in as the same user', async () => {
		const { api, storage, controller } = await loggedIn();
		const seen = recordStatuses(controller);
		const sent = api.requests.length;

		logInFromAnotherTab(api, storage, 1);
		await settle();

		expect(api.requests).toHaveLength(sent);
		expect(seen).toEqual([]);
		expect(status(controller)).toBe('authenticated');
	});

	it('authenticates an anonymous tab when another tab logs in', async () => {
		const { api, storage, controller } = createHarness();
		await controller.restore();
		const seen = recordStatuses(controller);

		logInFromAnotherTab(api, storage, 1);

		await vi.waitFor(() => expect(status(controller)).toBe('authenticated'));
		expect(seen).toEqual(['loading', 'authenticated']);
		expect(controller.state.get()).toMatchObject({ user: { id: 1 } });
	});

	it('ignores another user logging in once disposed', async () => {
		const { api, storage, controller } = await loggedIn();
		const sent = api.requests.length;

		controller.dispose();
		logInFromAnotherTab(api, storage, 2);
		await settle();

		expect(api.requests).toHaveLength(sent);
		expect(controller.state.get()).toMatchObject({ user: { id: 1 } });
	});

	it('no longer listens once disposed', async () => {
		const { storage, controller } = await loggedIn();

		controller.dispose();
		storage.removeItem(REFRESH_KEY);
		announceStorageChange(storage, REFRESH_KEY, null);

		expect(status(controller)).toBe('authenticated');
	});
});

describe('permissions', () => {
	it.each<[Role, Permission[]]>([
		['admin', ['billing.read', 'team.write']],
		['moderator', ['billing.read']],
		['user', []],
	])('grants the %s role exactly its permissions', async (role, granted) => {
		const api = new FakeApi();
		api.role = role;

		const { controller } = await loggedIn(api);

		const state = controller.state.get();
		expect(state.status === 'authenticated' ? [...state.permissions].sort() : undefined).toEqual(granted);
		expect(controller.hasAccess('billing.read')).toBe(granted.includes('billing.read'));
		expect(controller.hasAccess('team.write')).toBe(granted.includes('team.write'));
	});

	it('grants nothing while loading, when anonymous or after logout', async () => {
		const { controller } = createHarness();
		const access = () => [controller.hasAccess('billing.read'), controller.hasAccess('team.write')];
		expect(access()).toEqual([false, false]);

		await controller.restore();
		expect(access()).toEqual([false, false]);

		await controller.login(CREDENTIALS);
		controller.logout();
		expect(access()).toEqual([false, false]);
	});
});

describe('toSession', () => {
	it('exposes exactly state, hasAccess and request on a new object', async () => {
		const { controller } = await loggedIn();

		const session = toSession(controller);

		expect(session).not.toBe(controller);
		expect(Reflect.ownKeys(session).sort()).toEqual(['hasAccess', 'request', 'state']);
		for (const hidden of ['login', 'logout', 'restore', 'dispose']) {
			expect(hidden in session).toBe(false);
		}
		expect(JSON.stringify(session.state.get())).not.toContain('secret');
	});

	it('stays connected to the controller', async () => {
		const { controller } = await loggedIn();
		const session = toSession(controller);

		expect(session.hasAccess('team.write')).toBe(true);
		await expect(session.request('/carts/1')).resolves.toMatchObject({ path: '/auth/carts/1' });
		controller.logout();

		expect(session.state.get()).toEqual({ status: 'anonymous' });
		expect(session.hasAccess('team.write')).toBe(false);
	});
});
