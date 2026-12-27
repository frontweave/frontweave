import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type * as TeamStoreModule from '../src/createTeamStore';
import { findByText, fill, heading, settle, textsOf } from './support/dom';
import { createFakePlatform, SESSION_SECRET } from './support/fake-platform';
import { mountTeam, unmountAll } from './support/mount';

const { stores } = vi.hoisted(() => ({ stores: [] as { getState(): unknown }[] }));

vi.mock('../src/createTeamStore', async (importOriginal) => {
	const original = await importOriginal<typeof TeamStoreModule>();
	return {
		...original,
		createTeamStore: (...args: Parameters<typeof original.createTeamStore>) => {
			const store = original.createTeamStore(...args);
			stores.push(store);
			return store;
		},
	};
});

const FIRST_PAGE = '/users?limit=10&skip=0';
const SECOND_PAGE = '/users?limit=10&skip=10';
const fetchSpy = vi.fn(() => Promise.reject(new Error('direct fetch')));

const holdsReference = (value: unknown, targets: unknown[], seen = new Set<unknown>()): boolean => {
	if (targets.includes(value)) {
		return true;
	}
	if (typeof value !== 'object' || value === null || seen.has(value)) {
		return false;
	}
	seen.add(value);
	return Object.values(value).some((child) => holdsReference(child, targets, seen));
};

beforeEach(() => {
	stores.length = 0;
	fetchSpy.mockClear();
	vi.stubGlobal('fetch', fetchSpy);
});

afterEach(async () => {
	await unmountAll();
	vi.unstubAllGlobals();
});

describe('team requests', () => {
	it('loads the members page through the session request only, with an abort signal', async () => {
		const fake = createFakePlatform();

		const { element } = await mountTeam(fake.platform, '/');

		await findByText(element, 'a', 'Prénom1 Nom1');
		expect(fake.calls(FIRST_PAGE)).toHaveLength(1);
		expect(fake.calls(FIRST_PAGE)[0]?.[1]?.signal).toMatchObject({ aborted: false });
		expect(fetchSpy).not.toHaveBeenCalled();
	});

	it('loads a member and its carts through the session request only', async () => {
		const fake = createFakePlatform();

		const { element } = await mountTeam(fake.platform, '/2/orders');

		await findByText(element, '*', 'Aucune commande');
		expect(fake.calls('/users/2')).toHaveLength(1);
		expect(fake.calls('/carts/user/2')).toHaveLength(1);
		expect(fetchSpy).not.toHaveBeenCalled();
	});
});

describe('team cache', () => {
	it('keeps separate caches for two simultaneous mounts', async () => {
		const first = createFakePlatform('Alice');
		const second = createFakePlatform('Bruno');

		const one = await mountTeam(first.platform, '/2');
		await heading(one.element, 'Alice2 Nom2');
		const two = await mountTeam(second.platform, '/2');
		await heading(two.element, 'Bruno2 Nom2');

		expect(first.calls('/users/2')).toHaveLength(1);
		expect(second.calls('/users/2')).toHaveLength(1);
		expect(textsOf(one.element, 'h2')).not.toContain('Bruno2 Nom2');
		expect(textsOf(two.element, 'h2')).not.toContain('Alice2 Nom2');
	});

	it('requests again after a remount with another platform and never shows the first user data', async () => {
		const first = createFakePlatform('Alice');
		const second = createFakePlatform('Bruno');
		const one = await mountTeam(first.platform, '/2');
		await heading(one.element, 'Alice2 Nom2');
		await one.unmount();
		const release = second.hold('/users/2');

		const two = await mountTeam(second.platform, '/2');
		await vi.waitFor(() => expect(second.calls('/users/2')).toHaveLength(1));
		await settle();

		expect(document.body.textContent).not.toContain('Alice');
		release();
		await heading(two.element, 'Bruno2 Nom2');
		expect(document.body.textContent).not.toContain('Alice');
		expect(first.calls('/users/2')).toHaveLength(1);
	});

	it('never shows the previous member under a new id', async () => {
		const fake = createFakePlatform();
		const release = fake.hold('/users/3');
		const { element, navigator } = await mountTeam(fake.platform, '/2');
		await heading(element, 'Prénom2 Nom2');

		navigator.push('/3');
		await vi.waitFor(() => expect(fake.calls('/users/3')).toHaveLength(1));
		await settle();

		expect(textsOf(element, 'h2')).not.toContain('Prénom2 Nom2');
		release();
		await heading(element, 'Prénom3 Nom3');
	});

	it('never shows the previous page of members under a new page', async () => {
		const fake = createFakePlatform();
		const release = fake.hold(SECOND_PAGE);
		const { element, navigator } = await mountTeam(fake.platform, '/');
		await findByText(element, 'a', 'Prénom1 Nom1');

		navigator.push('/?page=2');
		await vi.waitFor(() => expect(fake.calls(SECOND_PAGE)).toHaveLength(1));
		await settle();

		expect(textsOf(element, 'a')).not.toContain('Prénom1 Nom1');
		release();
		await findByText(element, 'a', 'Prénom11 Nom11');
	});

	it('keeps the session and tokens out of the store state once data is loaded', async () => {
		const fake = createFakePlatform();
		const { element } = await mountTeam(fake.platform, '/2');
		await heading(element, 'Prénom2 Nom2');

		const state = stores.at(-1)?.getState();
		const serialised = JSON.stringify(state);

		expect(serialised).toContain('Prénom2');
		expect(serialised).not.toContain(SESSION_SECRET);
		expect(serialised).not.toContain('Session');
		expect(holdsReference(state, [fake.platform, fake.platform.session])).toBe(false);
	});
});

describe('team errors', () => {
	it('shows Introuvable without a retry for a 404', async () => {
		const fake = createFakePlatform();

		const { element } = await mountTeam(fake.platform, '/999');

		await vi.waitFor(() => expect(element.textContent).toContain('Introuvable'));
		expect(textsOf(element, 'button')).not.toContain('Réessayer');
	});

	it('shows an alert for a 500 and loads the member on Réessayer', async () => {
		const fake = createFakePlatform();
		fake.fail('/users/2', 500);
		const { element } = await mountTeam(fake.platform, '/2');
		const retry = await findByText(element, 'button', 'Réessayer');
		expect(element.querySelector('[role="alert"]')).not.toBeNull();
		expect(element.textContent).not.toContain('Introuvable');

		fake.recover('/users/2');
		retry.click();

		await heading(element, 'Prénom2 Nom2');
		expect(element.querySelector('[role="alert"]')).toBeNull();
	});
});

describe('team member update', () => {
	const submitFirstName = async (element: HTMLElement, firstName: string) => {
		await fill(element, 'Prénom', firstName);
		(await findByText(element, 'button', 'Enregistrer')).click();
	};

	it('replaces the cached member with the returned one without refetching it or the list', async () => {
		const fake = createFakePlatform();
		const { element, navigator } = await mountTeam(fake.platform, '/');
		await findByText(element, 'a', 'Prénom2 Nom2');
		navigator.push('/2');
		await heading(element, 'Prénom2 Nom2');
		navigator.push('/2/edit');

		await submitFirstName(element, 'Camille');

		await heading(element, 'Camille Serveur');
		await vi.waitFor(() => expect(element.textContent).toContain('Modifications enregistrées'));
		await settle();
		expect(fake.calls('/users/2', 'PUT')).toHaveLength(1);
		expect(fake.calls('/users/2')).toHaveLength(1);
		navigator.push('/');
		await vi.waitFor(() => expect(textsOf(element, 'a').length).toBeGreaterThan(5));
		await settle();
		expect(fake.calls(FIRST_PAGE)).toHaveLength(1);
	});

	it('shows Enregistrement impossible when the update fails', async () => {
		const fake = createFakePlatform();
		const { element, navigator } = await mountTeam(fake.platform, '/2');
		await heading(element, 'Prénom2 Nom2');
		navigator.push('/2/edit');
		await findByText(element, 'button', 'Enregistrer');
		fake.fail('/users/2', 500);

		await submitFirstName(element, 'Camille');

		await vi.waitFor(() => expect(element.textContent).toContain('Enregistrement impossible'));
		expect(navigator.path).toBe('/2/edit');
	});
});
