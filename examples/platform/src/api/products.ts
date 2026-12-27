import type { Session } from '../types';
import { get } from './get';
import type { Page, Product, ResourceId } from './types';

export const searchProducts = (
	session: Session,
	{ query, limit }: { query: string; limit: number },
	signal?: AbortSignal,
): Promise<Page<'products', Product>> =>
	get(session, `/products/search?q=${encodeURIComponent(query)}&limit=${limit}`, signal);

export const fetchCategory = (
	session: Session,
	slug: string,
	signal?: AbortSignal,
): Promise<Page<'products', Product>> => get(session, `/products/category/${encodeURIComponent(slug)}`, signal);

export const fetchProduct = (session: Session, id: ResourceId, signal?: AbortSignal): Promise<Product> =>
	get(session, `/products/${encodeURIComponent(id)}`, signal);
