import { expect, test } from 'vitest';
import { HttpError, isNotFound } from '../src/index';

test('recognises a 404 built by another copy of the package', () => {
	const foreignError = Object.assign(new Error('HTTP 404'), { status: 404 });

	expect(isNotFound(foreignError)).toBe(true);
	expect(isNotFound(new HttpError(404))).toBe(true);
});

test.each([new HttpError(500), new TypeError('network'), undefined, null, 'text'])('rejects %s', (error) => {
	expect(isNotFound(error)).toBe(false);
});
