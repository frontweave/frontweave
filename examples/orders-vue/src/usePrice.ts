import { formatPrice } from '@demo/platform';
import { usePlatform, useStore } from 'mfe-flow/vue';

export const usePrice = (): ((amount: number) => string) => {
	const currency = useStore(usePlatform().currency);
	return (amount) => formatPrice(amount, currency.value);
};
