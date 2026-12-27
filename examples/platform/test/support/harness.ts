import { afterEach } from 'vitest';
import { createSession } from '../../src/index';
import type { SessionController } from '../../src/index';
import { FakeApi } from './fake-api';
import { MemoryStorage } from './memory-storage';

export const BASE_URL = 'https://api.test';
export const REFRESH_KEY = 'frontweave:refresh-token';
export const USER_KEY = 'frontweave:user-id';
export const CREDENTIALS = { username: 'emilys', password: 'emilyspass' };

const controllers: SessionController[] = [];

afterEach(() => {
	controllers.splice(0).forEach((controller) => controller.dispose());
});

export const settle = () =>
	new Promise<void>((resolve) => {
		setTimeout(resolve, 0);
	});

export const createHarness = (api = new FakeApi(), storage = new MemoryStorage()) => {
	const controller = createSession({ baseUrl: BASE_URL, storage, fetch: api.fetch });
	controllers.push(controller);
	return { api, storage, controller };
};

export const loggedIn = async (api = new FakeApi()) => {
	const harness = createHarness(api);
	await harness.controller.login(CREDENTIALS);
	return harness;
};
