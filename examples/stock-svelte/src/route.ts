export type ProductTab = 'details' | 'reviews';

export type Route =
	| { name: 'search'; query: string }
	| { name: 'category'; slug: string }
	| { name: 'product'; id: string; tab: ProductTab }
	| { name: 'notFound' };

const CATEGORY_PATTERN = /^\/category\/([^/]+)$/;
const PRODUCT_PATTERN = /^\/(\d+)(\/reviews)?$/;

const decodeSlug = (raw: string): string | undefined => {
	try {
		return decodeURIComponent(raw);
	} catch {
		return undefined;
	}
};

const matchCategory = (raw: string): Route => {
	const slug = decodeSlug(raw);
	return slug === undefined ? { name: 'notFound' } : { name: 'category', slug };
};

const matchProduct = (id: string, reviews: string | undefined): Route => ({
	name: 'product',
	id,
	tab: reviews === undefined ? 'details' : 'reviews',
});

export const matchRoute = (path: string): Route => {
	const url = new URL(path, 'http://localhost');
	if (url.pathname === '/') {
		return { name: 'search', query: url.searchParams.get('q') ?? '' };
	}
	const category = CATEGORY_PATTERN.exec(url.pathname);
	if (category?.[1] !== undefined) {
		return matchCategory(category[1]);
	}
	const product = PRODUCT_PATTERN.exec(url.pathname);
	if (product?.[1] !== undefined) {
		return matchProduct(product[1], product[2]);
	}
	return { name: 'notFound' };
};

export const categoryPath = (slug: string): string => `/category/${encodeURIComponent(slug)}`;
