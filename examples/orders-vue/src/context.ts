import { inject, type ComputedRef, type InjectionKey } from 'vue';
import type { Cart, Platform } from '@demo/platform';
import type { Navigator } from 'mfe-flow/router';

export const platformKey: InjectionKey<Platform> = Symbol('platform');
export const navigatorKey: InjectionKey<Navigator> = Symbol('navigator');
export const orderCartKey: InjectionKey<ComputedRef<Cart | undefined>> = Symbol('order-cart');

const requireInjection = <T>(key: InjectionKey<T>, name: string): T => {
	const value = inject(key);
	if (value === undefined) {
		throw new Error(`${name} is not provided`);
	}
	return value;
};

export const usePlatform = (): Platform => requireInjection(platformKey, 'Platform');

export const useNavigator = (): Navigator => requireInjection(navigatorKey, 'Navigator');

export const useOrderCart = (): Cart => {
	const cart = requireInjection(orderCartKey, 'Order cart').value;
	if (cart === undefined) {
		throw new Error('Order cart is not loaded');
	}
	return cart;
};
