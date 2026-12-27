import { HttpError } from '@demo/platform';
import type { Member, Platform, RequestOptions, SessionState } from '@demo/platform';
import { createStore } from 'frontweave/store';
import { vi } from 'vitest';

export const SESSION_SECRET = 'access-secret-token';

export const createMember = (id: number, firstName = `Prénom${id}`): Member => ({
	id,
	firstName,
	lastName: `Nom${id}`,
	email: `membre${id}@example.test`,
	phone: '+33 1 00 00 00 00',
	company: { title: 'Ingénieur', department: 'Produit', name: 'Démo' },
});

type Hold = { path: string; released: Promise<void> };

const authenticated: SessionState = {
	status: 'authenticated',
	user: { id: 91, firstName: 'Sessionprénom', lastName: 'Sessionnom', email: 'session@example.test', role: 'admin' },
	organization: { name: 'Sessionorganisation', department: 'Sessionservice' },
	permissions: ['team.write'],
};

export const createFakePlatform = (firstName?: string) => {
	const members = Array.from({ length: 25 }, (_, index) =>
		createMember(index + 1, firstName === undefined ? undefined : `${firstName}${index + 1}`),
	);
	const failures = new Map<string, number>();
	const holds: Hold[] = [];

	const read = (path: string): unknown => {
		const url = new URL(path, 'https://api.test');
		const [, resource, first] = url.pathname.split('/');
		if (resource === 'carts') {
			return { carts: [], total: 0, skip: 0, limit: 0 };
		}
		if (first === undefined) {
			const skip = Number(url.searchParams.get('skip'));
			const limit = Number(url.searchParams.get('limit'));
			return { users: members.slice(skip, skip + limit), total: members.length, skip, limit };
		}
		const member = members.find((candidate) => candidate.id === Number(first));
		if (member === undefined) {
			throw new HttpError(404);
		}
		return member;
	};

	const write = (path: string, body: unknown): Member => {
		const id = Number(path.split('/')[2]);
		return { ...createMember(id), ...(body as Partial<Member>), lastName: 'Serveur' };
	};

	const request = vi.fn(async (path: string, options: RequestOptions = {}): Promise<unknown> => {
		await holds.find((hold) => hold.path === path)?.released;
		const status = failures.get(path);
		if (status !== undefined) {
			throw new HttpError(status);
		}
		return options.method === 'PUT' ? write(path, options.body) : read(path);
	});

	const platform: Platform = {
		session: Object.assign(
			{
				state: createStore<SessionState>(authenticated),
				hasAccess: () => true,
				request: request as Platform['session']['request'],
			},
			{ accessToken: SESSION_SECRET },
		),
		currency: createStore<'USD' | 'EUR'>('EUR'),
		setBreadcrumbs: vi.fn(),
		notify: vi.fn(),
	};

	const calls = (path: string, method: 'GET' | 'PUT' = 'GET') =>
		request.mock.calls.filter(([called, options]) => called === path && (options?.method ?? 'GET') === method);

	const hold = (path: string): (() => void) => {
		let release: () => void = () => undefined;
		const released = new Promise<void>((resolve) => {
			release = resolve;
		});
		holds.push({ path, released });
		return release;
	};

	return {
		platform,
		request,
		calls,
		hold,
		fail: (path: string, status: number) => void failures.set(path, status),
		recover: (path: string) => void failures.delete(path),
	};
};
