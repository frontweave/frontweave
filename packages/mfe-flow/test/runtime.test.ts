import { getInstance } from '@module-federation/runtime';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRemotes, RemoteLoadError } from '../src/runtime/index.js';
import type { RemoteDefinitions } from '../src/runtime/index.js';

vi.mock('@module-federation/runtime', () => ({ getInstance: vi.fn() }));

type Registration = { name: string; entry: string; type: string };

const registerRemotes = vi.fn<(remotes: Registration[], options: { force: boolean }) => void>();
const loadRemote = vi.fn<(id: string) => Promise<unknown>>();

const definitions: RemoteDefinitions = {
	catalog: { url: 'http://catalog.test' },
	cart: { url: 'http://cart.test' },
};

const registrations = () =>
	registerRemotes.mock.calls.map(([remotes, options]) => ({ ...remotes[0], force: options.force }));

const tokenOf = (entry: string | undefined) => new URL(entry ?? '').searchParams.get('t');

const failureOf = (promise: Promise<unknown>) =>
	promise.then(
		() => {
			throw new Error('expected the load to fail');
		},
		(error: unknown) => error,
	);

const deferred = () => {
	let resolve: (value: unknown) => void = () => undefined;
	let reject: (reason: unknown) => void = () => undefined;
	const promise = new Promise<unknown>((onResolve, onReject) => {
		resolve = onResolve;
		reject = onReject;
	});
	return { promise, resolve, reject };
};

beforeEach(() => {
	registerRemotes.mockReset();
	loadRemote.mockReset();
	vi.mocked(getInstance).mockReset();
	vi.mocked(getInstance).mockReturnValue({ registerRemotes, loadRemote } as unknown as ReturnType<typeof getInstance>);
});

afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

describe('createRemotes setup', () => {
	it('does not request anything or throw for bad definitions', () => {
		expect(() => createRemotes({ broken: { url: '' }, junk: { url: 'not a url' } })).not.toThrow();
		expect(registerRemotes).not.toHaveBeenCalled();
		expect(loadRemote).not.toHaveBeenCalled();
	});

	it('loads a healthy remote while another one is broken', async () => {
		const loaded = { default: 'cart' };
		loadRemote.mockImplementation(async (id) => {
			if (id.startsWith('catalog/')) {
				throw new Error('down');
			}
			return loaded;
		});
		const remotes = createRemotes({ ...definitions, empty: { url: '' } }, { retryDelayMs: 0 });

		const [catalog, empty, cart] = await Promise.allSettled([
			remotes.load('catalog', 'ProductList'),
			remotes.load('empty', 'Anything'),
			remotes.load('cart', 'CartSummary'),
		]);

		expect(catalog.status).toBe('rejected');
		expect(empty.status).toBe('rejected');
		expect(cart).toEqual({ status: 'fulfilled', value: loaded });
	});
});

describe('lazy registration', () => {
	it('registers a remote as an ES module right before its first load and returns the module', async () => {
		const loaded = { default: 'list' };
		loadRemote.mockResolvedValue(loaded);

		await expect(createRemotes(definitions).load('catalog', 'ProductList')).resolves.toBe(loaded);

		expect(registrations()).toEqual([
			{ name: 'catalog', type: 'module', force: false, entry: expect.stringMatching(/^http:\/\/catalog\.test\/mf-manifest\.json\?t=.+$/) },
		]);
		expect(loadRemote).toHaveBeenCalledWith('catalog/ProductList');
		expect(registerRemotes.mock.invocationCallOrder[0]).toBeLessThan(loadRemote.mock.invocationCallOrder[0] ?? 0);
	});

	it('registers a remote only once across several loads', async () => {
		loadRemote.mockResolvedValue({});
		const remotes = createRemotes(definitions);

		await remotes.load('catalog', 'ProductList');
		await Promise.all([remotes.load('catalog', 'ProductDetails'), remotes.load('catalog', 'ProductList')]);

		expect(registrations().map(({ name }) => name)).toEqual(['catalog']);
	});

	it('strips trailing slashes from the url', async () => {
		loadRemote.mockResolvedValue({});

		await createRemotes({ catalog: { url: 'http://catalog.test/app///' } }).load('catalog', 'ProductList');

		expect(registrations()[0]?.entry).toMatch(/^http:\/\/catalog\.test\/app\/mf-manifest\.json\?t=.+$/);
	});

	it('uses a different token for every registration even within the same millisecond', async () => {
		vi.spyOn(Date, 'now').mockReturnValue(1_900_000_000_000);
		loadRemote.mockRejectedValue(new Error('down'));
		const remotes = createRemotes(definitions, { retryDelayMs: 0 });

		await Promise.allSettled([remotes.load('catalog', 'ProductList'), remotes.load('cart', 'CartSummary')]);

		const tokens = registrations().map(({ entry }) => tokenOf(entry));
		expect(tokens.length).toBeGreaterThanOrEqual(4);
		expect(new Set(tokens).size).toBe(tokens.length);
	});
});

describe('retries', () => {
	it('forces a fresh registration and recovers after a rejected attempt', async () => {
		const loaded = { default: 'list' };
		loadRemote.mockRejectedValueOnce(new Error('stale chunk')).mockResolvedValue(loaded);

		await expect(createRemotes(definitions, { retryDelayMs: 0 }).load('catalog', 'ProductList')).resolves.toBe(loaded);

		const [first, second] = registrations();
		expect(registrations().map(({ force }) => force)).toEqual([false, true]);
		expect(tokenOf(second?.entry)).not.toBe(tokenOf(first?.entry));
	});

	it('retries when an attempt resolves to null', async () => {
		const loaded = { default: 'list' };
		loadRemote.mockResolvedValueOnce(null).mockResolvedValue(loaded);

		await expect(createRemotes(definitions, { retryDelayMs: 0 }).load('catalog', 'ProductList')).resolves.toBe(loaded);

		expect(registrations().map(({ force }) => force)).toEqual([false, true]);
	});

	it.each([new TypeError('Failed to fetch'), new Error(''), 'plain string', undefined])(
		'retries whatever the failure is: %s',
		async (failure) => {
			loadRemote.mockRejectedValueOnce(failure).mockResolvedValue('ok');

			await expect(createRemotes(definitions, { retryDelayMs: 0 }).load('catalog', 'ProductList')).resolves.toBe('ok');
		},
	);

	it('makes two extra attempts by default then rejects with the last error', async () => {
		const last = new Error('third');
		loadRemote
			.mockRejectedValueOnce(new Error('first'))
			.mockRejectedValueOnce(new Error('second'))
			.mockRejectedValue(last);

		const error = await failureOf(createRemotes(definitions, { retryDelayMs: 0 }).load('catalog', 'ProductList'));

		expect(loadRemote).toHaveBeenCalledTimes(3);
		expect(registrations().map(({ force }) => force)).toEqual([false, true, true]);
		expect(error).toBeInstanceOf(RemoteLoadError);
		expect(error).toMatchObject({ remote: 'catalog', module: 'ProductList' });
		expect((error as RemoteLoadError).cause).toBe(last);
		expect((error as RemoteLoadError).message).toContain('catalog/ProductList');
	});

	it.each([0, 4])('honours retries: %i', async (retries) => {
		loadRemote.mockRejectedValue(new Error('down'));

		await failureOf(createRemotes(definitions, { retries, retryDelayMs: 0 }).load('catalog', 'ProductList'));

		expect(loadRemote).toHaveBeenCalledTimes(retries + 1);
	});

	it('waits 300 ms before retrying by default', async () => {
		vi.useFakeTimers();
		loadRemote.mockRejectedValueOnce(new Error('down')).mockResolvedValue('ok');
		const load = createRemotes(definitions).load('catalog', 'ProductList');

		await vi.advanceTimersByTimeAsync(299);
		expect(loadRemote).toHaveBeenCalledTimes(1);

		await vi.advanceTimersByTimeAsync(1);
		await expect(load).resolves.toBe('ok');
		expect(loadRemote).toHaveBeenCalledTimes(2);
	});

	it('starts a new full cycle with a forced registration on a load following a failure', async () => {
		loadRemote.mockRejectedValue(new Error('down'));
		const remotes = createRemotes(definitions, { retries: 1, retryDelayMs: 0 });
		await failureOf(remotes.load('catalog', 'ProductList'));
		registerRemotes.mockClear();
		loadRemote.mockReset();
		loadRemote.mockRejectedValueOnce(new Error('still down')).mockResolvedValue('back');

		await expect(remotes.load('catalog', 'ProductList')).resolves.toBe('back');

		expect(registrations().map(({ force }) => force)).toEqual([true, true]);
		expect(loadRemote).toHaveBeenCalledTimes(2);
	});
});

describe('concurrent failures', () => {
	it('shares one re-registration between attempts failing together', async () => {
		loadRemote
			.mockRejectedValueOnce(new Error('down'))
			.mockRejectedValueOnce(new Error('down'))
			.mockResolvedValue('ok');
		const remotes = createRemotes(definitions, { retryDelayMs: 0 });

		await expect(
			Promise.all([remotes.load('catalog', 'ProductList'), remotes.load('catalog', 'ProductDetails')]),
		).resolves.toEqual(['ok', 'ok']);

		expect(registrations().map(({ force }) => force)).toEqual([false, true]);
	});

	it('does not register again for a late failure of an attempt made on an older registration', async () => {
		const slow = deferred();
		loadRemote
			.mockRejectedValueOnce(new Error('down'))
			.mockReturnValueOnce(slow.promise)
			.mockResolvedValue('ok');
		const remotes = createRemotes(definitions, { retryDelayMs: 0 });
		const fast = remotes.load('catalog', 'ProductList');
		const late = remotes.load('catalog', 'ProductDetails');

		await expect(fast).resolves.toBe('ok');
		slow.reject(new Error('down'));

		await expect(late).resolves.toBe('ok');
		expect(registrations().map(({ force }) => force)).toEqual([false, true]);
	});
});

describe('immediate failures', () => {
	it.each([
		['missing', definitions],
		['toString', definitions],
		['empty', { empty: { url: '' } }],
	])('rejects %s at once without retrying', async (remote, remoteDefinitions) => {
		vi.useFakeTimers();

		const error = await failureOf(createRemotes(remoteDefinitions).load(remote, 'Thing'));

		expect(error).toBeInstanceOf(RemoteLoadError);
		expect(error).toMatchObject({ remote, module: 'Thing' });
		expect((error as RemoteLoadError).message).toContain(`${remote}/Thing`);
		expect(registerRemotes).not.toHaveBeenCalled();
		expect(loadRemote).not.toHaveBeenCalled();
	});

	it('explains that the mfeHost plugin is missing when there is no federation instance', async () => {
		vi.mocked(getInstance).mockReturnValue(null);

		const error = await failureOf(createRemotes(definitions, { retryDelayMs: 0 }).load('catalog', 'ProductList'));

		expect(error).toBeInstanceOf(RemoteLoadError);
		expect(String((error as RemoteLoadError).cause)).toContain('mfeHost');
	});
});
