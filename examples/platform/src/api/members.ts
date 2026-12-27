import type { Session } from '../types';
import { get } from './get';
import type { Member, MemberChanges, Page, Pagination, ResourceId } from './types';

export const fetchMembers = (
	session: Session,
	{ limit, skip }: Pagination,
	signal?: AbortSignal,
): Promise<Page<'users', Member>> => get(session, `/users?limit=${limit}&skip=${skip}`, signal);

export const fetchMember = (session: Session, id: ResourceId, signal?: AbortSignal): Promise<Member> =>
	get(session, `/users/${encodeURIComponent(id)}`, signal);

export const updateMember = (
	session: Session,
	id: ResourceId,
	{ firstName, lastName, email }: MemberChanges,
): Promise<Member> =>
	session.request<Member>(`/users/${encodeURIComponent(id)}`, {
		method: 'PUT',
		body: { firstName, lastName, email },
	});
