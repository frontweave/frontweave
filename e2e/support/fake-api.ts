import type { BrowserContext, Request, Route } from '@playwright/test';

export type Role = 'admin' | 'moderator' | 'user';

export type Account = {
	id: number;
	username: string;
	password: string;
	firstName: string;
	lastName: string;
	email: string;
	role: Role;
};

export const accounts: Record<Role, Account> = {
	admin: { id: 1, username: 'emilys', password: 'emilyspass', firstName: 'Emily', lastName: 'Johnson', email: 'emily@example.test', role: 'admin' },
	moderator: { id: 2, username: 'oliviaw', password: 'oliviawpass', firstName: 'Olivia', lastName: 'Wilson', email: 'olivia@example.test', role: 'moderator' },
	user: { id: 3, username: 'averyp', password: 'averyppass', firstName: 'Avery', lastName: 'Perez', email: 'avery@example.test', role: 'user' },
};

export type Review = { rating: number; comment: string; reviewerName: string; date: string };

export type Product = {
	id: number;
	title: string;
	description: string;
	category: string;
	price: number;
	stock: number;
	brand: string;
	thumbnail: string;
	reviews: Review[];
};

export type CartProduct = { id: number; title: string; price: number; quantity: number; total: number };

export type Cart = {
	id: number;
	userId: number;
	total: number;
	discountedTotal: number;
	totalProducts: number;
	totalQuantity: number;
	products: CartProduct[];
};

export type Member = {
	id: number;
	firstName: string;
	lastName: string;
	email: string;
	phone: string;
	company: { title: string; department: string; name: string };
};

export type Method = 'GET' | 'PUT' | 'POST';

export type RecordedRequest = { method: string; path: string; search: string; body: unknown; token: string | undefined };

export type Hold = { release(): Promise<void> };

const size = 25;
const ids = Array.from({ length: size }, (_, index) => index + 1);
const thumbnail = 'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==';

const createProduct = (id: number): Product => ({
	id,
	title: `Produit ${id}`,
	description: `Description ${id}`,
	category: id % 2 === 1 ? 'beauty' : 'furniture',
	price: id * 10,
	stock: id + 100,
	brand: 'Marque',
	thumbnail,
	reviews: ['A', 'B'].map((letter) => ({
		rating: 4,
		comment: `Avis ${letter} du produit ${id}`,
		reviewerName: `Lecteur ${letter}`,
		date: '2026-01-15T10:00:00.000Z',
	})),
});

const createCartLine = (productId: number): CartProduct => {
	const { id, title, price } = createProduct(productId);
	const quantity = (id % 3) + 2;
	return { id, title, price, quantity, total: price * quantity };
};

const createCart = (id: number): Cart => {
	const products = [0, 1, 2].map((offset) => createCartLine(((id - 1 + offset) % size) + 1));
	const total = products.reduce((sum, line) => sum + line.total, 0);
	return {
		id,
		userId: ((id - 1) % 20) + 1,
		total,
		discountedTotal: total - id - 5,
		totalProducts: products.length,
		totalQuantity: products.reduce((sum, line) => sum + line.quantity, 0),
		products,
	};
};

const createMember = (id: number): Member => ({
	id,
	firstName: `Prénom${id}`,
	lastName: `Nom${id}`,
	email: `membre${id}@example.test`,
	phone: `+33 1 00 00 00 ${String(id).padStart(2, '0')}`,
	company: { title: 'Ingénieur', department: 'Produit', name: 'Démo' },
});

export const carts = ids.map(createCart);
export const products = ids.map(createProduct);

type Reply = { status: number; body: unknown };

type Pause = { method: Method; path: string; open: Promise<void>; delivered: () => void };

type Failure = { path: string; status: number };

const ok = (body: unknown): Reply => ({ status: 200, body });
const refusal = (status: number): Reply => ({ status, body: { message: `status ${status}` } });
const found = (value: unknown): Reply => (value === undefined ? refusal(404) : ok(value));

const corsHeaders = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Headers': '*',
	'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
};

const fieldsOf = (body: unknown): Record<string, unknown> =>
	typeof body === 'object' && body !== null ? Object.fromEntries(Object.entries(body)) : {};

const bodyOf = (request: Request): unknown => {
	const data = request.postData();
	return data === null ? undefined : JSON.parse(data);
};

const tokenOf = async (request: Request) => (await request.headerValue('authorization'))?.replace(/^Bearer /, '');

const pageOf = <Key extends string, T>(key: Key, items: T[], query: URLSearchParams) => {
	const skip = Number(query.get('skip') ?? 0);
	const limit = Number(query.get('limit') ?? 30);
	const slice = items.slice(skip, skip + limit);
	return { [key]: slice, total: items.length, skip, limit: slice.length };
};

export const createFakeApi = () => {
	const members = ids.map(createMember);
	const requests: RecordedRequest[] = [];
	const accessTokens = new Map<string, Account>();
	const refreshTokens = new Map<string, Account>();
	const issuedAccessTokens: string[] = [];
	const pauses: Pause[] = [];
	const failures: Failure[] = [];
	const releases: (() => void)[] = [];
	let refreshRefused = false;
	let sequence = 0;

	const issueTokens = (account: Account) => {
		sequence += 1;
		const accessToken = `access-${account.username}-${sequence}`;
		const refreshToken = `refresh-${account.username}-${sequence}`;
		accessTokens.set(accessToken, account);
		refreshTokens.set(refreshToken, account);
		issuedAccessTokens.push(accessToken);
		return { accessToken, refreshToken };
	};

	const login = (body: unknown) => {
		const { username, password } = fieldsOf(body);
		const account = Object.values(accounts).find((one) => one.username === username && one.password === password);
		return account ? ok(issueTokens(account)) : refusal(400);
	};

	const refresh = (body: unknown) => {
		const account = refreshTokens.get(String(fieldsOf(body).refreshToken));
		return account && !refreshRefused ? ok(issueTokens(account)) : refusal(403);
	};

	const profile = ({ id, firstName, lastName, email, role }: Account) => ({
		id,
		firstName,
		lastName,
		email,
		role,
		company: { name: 'Démo', department: 'Produit' },
	});

	const search = (query: URLSearchParams) => {
		const term = (query.get('q') ?? '').toLowerCase();
		return pageOf('products', products.filter((product) => product.title.toLowerCase().includes(term)), query);
	};

	const updateMember = (id: number, body: unknown) => {
		const member = members.find((one) => one.id === id);
		return found(member && { ...member, ...fieldsOf(body) });
	};

	const readData = (path: string, query: URLSearchParams): Reply => {
		const [, resource, first, second] = path.split('/');
		if (resource === 'carts' && first === 'user') {
			return ok(pageOf('carts', carts.filter((cart) => cart.userId === Number(second)), query));
		}
		if (resource === 'carts') {
			return first ? found(carts.find((cart) => cart.id === Number(first))) : ok(pageOf('carts', carts, query));
		}
		if (resource === 'products' && first === 'search') {
			return ok(search(query));
		}
		if (resource === 'products' && first === 'category') {
			return ok(pageOf('products', products.filter((product) => product.category === second), query));
		}
		if (resource === 'products') {
			return found(products.find((product) => product.id === Number(first)));
		}
		if (resource === 'users') {
			return first ? found(members.find((member) => member.id === Number(first))) : ok(pageOf('users', members, query));
		}
		return refusal(404);
	};

	const answer = ({ method, body, token }: RecordedRequest, url: URL): Reply => {
		const path = url.pathname;
		if (path === '/auth/login' && method === 'POST') {
			return login(body);
		}
		if (path === '/auth/refresh' && method === 'POST') {
			return refresh(body);
		}
		const account = token === undefined ? undefined : accessTokens.get(token);
		if (!account) {
			return refusal(401);
		}
		if (path === '/auth/me') {
			return ok(profile(account));
		}
		const dataPath = path.replace(/^\/auth/, '');
		if (method === 'PUT') {
			return updateMember(Number(dataPath.split('/')[2]), body);
		}
		return readData(dataPath, url.searchParams);
	};

	const send = (route: Route, { status, body }: Reply) =>
		route.fulfill({ status, headers: corsHeaders, contentType: 'application/json', body: JSON.stringify(body) });

	const takeFailure = (path: string) => {
		const index = failures.findIndex((failure) => failure.path === path);
		return index < 0 ? undefined : failures.splice(index, 1)[0];
	};

	const takePause = (method: string, path: string) => {
		const index = pauses.findIndex((pause) => pause.method === method && pause.path === path);
		return index < 0 ? undefined : pauses.splice(index, 1)[0];
	};

	const handle = async (route: Route) => {
		const request = route.request();
		const url = new URL(request.url());
		const method = request.method();
		if (method === 'OPTIONS') {
			await route.fulfill({ status: 204, headers: corsHeaders });
			return;
		}
		if (url.pathname === '/settle') {
			await send(route, ok({}));
			return;
		}
		const recorded = { method, path: url.pathname, search: url.search, body: bodyOf(request), token: await tokenOf(request) };
		requests.push(recorded);
		const pause = takePause(method, url.pathname);
		await pause?.open;
		const failure = takeFailure(url.pathname);
		await send(route, failure ? refusal(failure.status) : answer(recorded, url)).catch((error: unknown) => {
			if (!pause) {
				throw error;
			}
		});
		pause?.delivered();
	};

	const hold = (path: string, method: Method = 'GET'): Hold => {
		let open = () => {};
		let delivered = () => {};
		const done = new Promise<void>((resolve) => {
			delivered = resolve;
		});
		const pause = {
			method,
			path,
			open: new Promise<void>((resolve) => {
				open = resolve;
			}),
			delivered: () => delivered(),
		};
		pauses.push(pause);
		releases.push(() => open());
		return {
			release: () => {
				open();
				return done;
			},
		};
	};

	return {
		requests,
		issuedAccessTokens,
		install: (context: BrowserContext) => context.route('https://dummyjson.com/**', handle),
		count: (path: string, method: Method = 'GET') =>
			requests.filter((request) => request.path === path && request.method === method).length,
		hold,
		failOnce: (path: string, status: number) => void failures.push({ path, status }),
		expireAccessTokens: () => accessTokens.clear(),
		refuseRefresh: () => {
			refreshRefused = true;
		},
		renameMember: (id: number, firstName: string) => {
			const member = members.find((one) => one.id === id);
			if (member) {
				member.firstName = firstName;
			}
		},
		releaseAll: () => releases.forEach((release) => release()),
	};
};

export type FakeApi = ReturnType<typeof createFakeApi>;
