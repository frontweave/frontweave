import type { Currency } from './types';

const DEMO_RATE_FROM_USD: Record<Currency, number> = { USD: 1, EUR: 0.9 };

export const formatPrice = (amount: number, currency: Currency): string =>
	new Intl.NumberFormat('fr-FR', { style: 'currency', currency }).format(amount * DEMO_RATE_FROM_USD[currency]);
