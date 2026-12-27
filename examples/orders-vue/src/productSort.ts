import type { CartProduct } from '@demo/platform';

export type ProductSortKey = 'price' | 'quantity';

export const productSortOptions: readonly { value: ProductSortKey; label: string }[] = [
	{ value: 'price', label: 'Prix' },
	{ value: 'quantity', label: 'Quantité' },
];

const comparators: Record<ProductSortKey, (a: CartProduct, b: CartProduct) => number> = {
	price: (a, b) => a.total - b.total,
	quantity: (a, b) => a.quantity - b.quantity,
};

export const toProductSortKey = (value: unknown): ProductSortKey | undefined =>
	productSortOptions.find((option) => option.value === value)?.value;

export const sortProducts = (products: readonly CartProduct[], sortKey: ProductSortKey | undefined): CartProduct[] => {
	const sorted = [...products];
	return sortKey === undefined ? sorted : sorted.sort(comparators[sortKey]);
};
