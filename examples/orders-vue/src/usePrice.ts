import { formatPrice } from '@demo/platform';
import { usePlatform, useStore } from 'frontweave/vue';

export const usePrice = (): ((amount: number) => string) => {
	const currency = useStore(usePlatform().currency);
	return (amount) => formatPrice(amount, currency.value);
};
