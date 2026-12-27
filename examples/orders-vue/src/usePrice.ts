import { formatPrice } from '@demo/platform';
import { useStore } from 'mfe-flow/vue';
import { usePlatform } from './context';

export const usePrice = (): ((amount: number) => string) => {
	const currency = useStore(usePlatform().currency);
	return (amount) => formatPrice(amount, currency.value);
};
