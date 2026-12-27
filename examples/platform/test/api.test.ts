import { describe, expect, it } from 'vitest';
import {
	fetchCart,
	fetchCarts,
	fetchCategory,
	fetchMember,
	fetchMembers,
	fetchProduct,
	fetchUserCarts,
	searchProducts,
	toSession,
	updateMember,
} from '../src/index';
import type { Session } from '../src/index';
import { BASE_URL, loggedIn } from './support/harness';

const connected = async () => {
	const { api, controller } = await loggedIn();
	return { api, session: toSession(controller) };
};

type Call = (session: Session, signal?: AbortSignal) => Promise<unknown>;

const calls: [string, Call, string, Record<string, string>][] = [
	['fetchCarts', (session, signal) => fetchCarts(session, { limit: 10, skip: 20 }, signal), '/auth/carts', { limit: '10', skip: '20' }],
	['fetchCart', (session, signal) => fetchCart(session, 7, signal), '/auth/carts/7', {}],
	['fetchUserCarts', (session, signal) => fetchUserCarts(session, 5, signal), '/auth/carts/user/5', {}],
	['searchProducts', (session, signal) => searchProducts(session, { query: 'phone', limit: 12 }, signal), '/auth/products/search', { q: 'phone', limit: '12' }],
	['fetchCategory', (session, signal) => fetchCategory(session, 'beauty', signal), '/auth/products/category/beauty', {}],
	['fetchProduct', (session, signal) => fetchProduct(session, 3, signal), '/auth/products/3', {}],
	['fetchMembers', (session, signal) => fetchMembers(session, { limit: 10, skip: 0 }, signal), '/auth/users', { limit: '10', skip: '0' }],
	['fetchMember', (session, signal) => fetchMember(session, 4, signal), '/auth/users/4', {}],
];

describe('typed calls', () => {
	it.each(calls)('%s reads its endpoint and returns the response body', async (_, call, path, query) => {
		const { api, session } = await connected();

		const body = await call(session);

		const sent = api.requests.at(-1);
		expect(sent?.method).toBe('GET');
		expect(sent?.path).toBe(path);
		expect(Object.fromEntries(sent?.search ?? [])).toEqual(query);
		expect(sent?.href.startsWith(`${BASE_URL}/auth/`)).toBe(true);
		expect(body).toMatchObject({ path });
	});

	it.each(calls)('%s can be aborted', async (_, call, path) => {
		const { api, session } = await connected();
		api.hold(path);
		const abort = new AbortController();

		const pending = call(session, abort.signal);
		abort.abort();

		await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
	});

	it('updateMember puts the three fields on the member', async () => {
		const { api, session } = await connected();
		const changes = { firstName: 'Noor', lastName: 'Ali', email: 'noor@example.com' };

		await updateMember(session, 4, changes);

		const sent = api.requests.at(-1);
		expect(sent?.method).toBe('PUT');
		expect(sent?.href).toBe(`${BASE_URL}/auth/users/4`);
		expect(sent?.body).toEqual(changes);
	});

	it('encodes the search query', async () => {
		const { api, session } = await connected();
		const query = 'a b&limit=99#é/?';

		await searchProducts(session, { query, limit: 12 });

		const sent = api.requests.at(-1);
		expect(sent?.href).toContain(`q=${encodeURIComponent(query)}`);
		expect(sent?.search.get('q')).toBe(query);
		expect(sent?.search.getAll('limit')).toEqual(['12']);
	});

	it('encodes the category slug', async () => {
		const { api, session } = await connected();
		const slug = '../users?limit=0#x';

		await fetchCategory(session, slug);

		expect(api.requests.at(-1)?.href).toBe(`${BASE_URL}/auth/products/category/${encodeURIComponent(slug)}`);
	});
});
