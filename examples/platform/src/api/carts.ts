import type { Session } from '../types';
import { get } from './get';
import type { Cart, Page, Pagination, ResourceId } from './types';

export const fetchCarts = (
	session: Session,
	{ limit, skip }: Pagination,
	signal?: AbortSignal,
): Promise<Page<'carts', Cart>> => get(session, `/carts?limit=${limit}&skip=${skip}`, signal);

export const fetchCart = (session: Session, id: ResourceId, signal?: AbortSignal): Promise<Cart> =>
	get(session, `/carts/${encodeURIComponent(id)}`, signal);

export const fetchUserCarts = (
	session: Session,
	userId: ResourceId,
	signal?: AbortSignal,
): Promise<Page<'carts', Cart>> => get(session, `/carts/user/${encodeURIComponent(userId)}`, signal);
