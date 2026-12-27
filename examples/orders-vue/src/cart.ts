import type { Cart, CartProduct } from '@demo/platform';

export const findCartProduct = (cart: Cart | undefined, productId: string | undefined): CartProduct | undefined =>
	cart?.products.find((product) => String(product.id) === productId);
