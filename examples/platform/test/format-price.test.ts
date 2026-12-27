import { describe, expect, it } from 'vitest';
import { formatPrice } from '../src/index';
import type { Currency } from '../src/index';

const plainSpaces = (text: string) => text.replace(/\s/g, ' ');

describe('formatPrice', () => {
	it.each<[number, Currency, string]>([
		[1234.5, 'USD', '1 234,50 $US'],
		[1234.5, 'EUR', '1 111,05 €'],
		[100, 'EUR', '90,00 €'],
		[0, 'USD', '0,00 $US'],
		[0.999, 'USD', '1,00 $US'],
	])('formats %d dollars in %s for fr-FR', (amount, currency, expected) => {
		expect(plainSpaces(formatPrice(amount, currency))).toBe(expected);
	});
});
