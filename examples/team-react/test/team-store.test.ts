import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTeamStore } from '../src/createTeamStore';
import { createFakePlatform, SESSION_SECRET } from './support/fake-platform';

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('createTeamStore', () => {
	it('gives each call its own store', () => {
		const first = createTeamStore(createFakePlatform().platform);
		const second = createTeamStore(createFakePlatform().platform);

		expect(first).not.toBe(second);
		expect(first.getState()).not.toBe(second.getState());
	});

	it('keeps the session and tokens out of its state', () => {
		const state = JSON.stringify(createTeamStore(createFakePlatform().platform).getState());

		expect(state).not.toContain(SESSION_SECRET);
		expect(state).not.toContain('Session');
	});

	it('requests nothing when created', () => {
		const { platform, request } = createFakePlatform();

		createTeamStore(platform);

		expect(request).not.toHaveBeenCalled();
	});
});
