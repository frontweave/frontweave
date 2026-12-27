import type { Role } from '../../src/index';

export type RecordedRequest = {
	method: string;
	href: string;
	path: string;
	search: URLSearchParams;
	authorization: string | null;
	body: unknown;
};

type Hold = { path: string; released: Promise<void> };

const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const abortable = (released: Promise<void>, signal: AbortSignal | null | undefined) =>
	new Promise<void>((resolve, reject) => {
		const abort = () => reject(signal?.reason);
		if (signal?.aborted) {
			abort();
			return;
		}
		signal?.addEventListener('abort', abort, { once: true });
		void released.then(resolve);
	});

export class FakeApi {
	role: Role = 'admin';
	userId = 1;
	readonly requests: RecordedRequest[] = [];
	readonly accessTokens: string[] = [];
	private readonly validAccessTokens = new Set<string>();
	private refreshToken: string | null = null;
	private holds: Hold[] = [];
	private readonly statuses = new Map<string, number>();
	private readonly offline = new Set<string>();
	private issued = 0;

	readonly fetch: typeof fetch = async (input, init) => {
		const request = this.record(input, init);
		const signal = init?.signal ?? (input instanceof Request ? input.signal : undefined);
		const hold = this.holds.find((candidate) => candidate.path === request.path);
		await abortable(hold?.released ?? Promise.resolve(), signal);
		if (this.offline.has(request.path)) {
			throw new TypeError('Failed to fetch');
		}
		const status = this.statuses.get(request.path);
		return status === undefined ? this.answer(request) : json({ message: 'forced' }, status);
	};

	to(path: string): RecordedRequest[] {
		return this.requests.filter((request) => request.path === path);
	}

	hold(path: string): () => void {
		let release: () => void = () => undefined;
		const released = new Promise<void>((resolve) => {
			release = resolve;
		});
		const hold = { path, released };
		this.holds.push(hold);
		return () => {
			this.holds = this.holds.filter((candidate) => candidate !== hold);
			release();
		};
	}

	respondWith(path: string, status: number): void {
		this.statuses.set(path, status);
	}

	disconnect(path: string): void {
		this.offline.add(path);
	}

	reconnect(path: string): void {
		this.offline.delete(path);
	}

	expireAccessTokens(): void {
		this.validAccessTokens.clear();
	}

	grantRefreshToken(): string {
		this.issued += 1;
		this.refreshToken = `refresh-secret-${this.issued}`;
		return this.refreshToken;
	}

	private record(input: RequestInfo | URL, init: RequestInit | undefined): RecordedRequest {
		const source = input instanceof Request ? input : undefined;
		const href = input instanceof Request ? input.url : String(input);
		const url = new URL(href);
		const body = init?.body;
		const request = {
			method: init?.method ?? source?.method ?? 'GET',
			href,
			path: url.pathname,
			search: url.searchParams,
			authorization: new Headers(init?.headers ?? source?.headers).get('authorization'),
			body: typeof body === 'string' ? (JSON.parse(body) as unknown) : undefined,
		};
		this.requests.push(request);
		return request;
	}

	private issueTokens() {
		const refreshToken = this.grantRefreshToken();
		const accessToken = `access-secret-${this.issued}`;
		this.accessTokens.push(accessToken);
		this.validAccessTokens.add(accessToken);
		return { accessToken, refreshToken };
	}

	private answer({ path, search, authorization, body }: RecordedRequest): Response {
		const payload = (body ?? {}) as { username?: string; password?: string; refreshToken?: string };
		if (path === '/auth/login') {
			return payload.password === `${payload.username}pass` ? json(this.issueTokens()) : json({ message: 'Invalid credentials' }, 400);
		}
		if (path === '/auth/refresh') {
			const accepted = this.refreshToken !== null && payload.refreshToken === this.refreshToken;
			return accepted ? json(this.issueTokens()) : json({ message: 'Invalid refresh token' }, 403);
		}
		if (!this.validAccessTokens.has(authorization?.replace(/^Bearer /, '') ?? '')) {
			return json({ message: 'Token expired' }, 401);
		}
		if (path === '/auth/me') {
			return json({
				id: this.userId,
				firstName: 'Emily',
				lastName: 'Johnson',
				email: 'emily@example.com',
				role: this.role,
				company: { name: 'Dooley', department: 'Engineering', title: 'Manager' },
			});
		}
		return json({ path, query: search.toString() });
	}
}
