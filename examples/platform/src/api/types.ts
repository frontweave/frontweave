export type ResourceId = number | string;

export type Pagination = { limit: number; skip: number };

export type Page<Key extends string, T> = Record<Key, T[]> & { total: number; skip: number; limit: number };

export type CartProduct = { id: number; title: string; price: number; quantity: number; total: number };

export type Cart = {
	id: number;
	userId: number;
	total: number;
	discountedTotal: number;
	totalProducts: number;
	totalQuantity: number;
	products: CartProduct[];
};

export type Review = { rating: number; comment: string; reviewerName: string; date: string };

export type Product = {
	id: number;
	title: string;
	description: string;
	category: string;
	price: number;
	stock: number;
	brand?: string;
	thumbnail: string;
	reviews: Review[];
};

export type Member = {
	id: number;
	firstName: string;
	lastName: string;
	email: string;
	phone: string;
	company: { title: string; department: string; name: string };
};

export type MemberChanges = { firstName: string; lastName: string; email: string };
