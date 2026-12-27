import { createApi } from '@reduxjs/toolkit/query/react';
import type { Cart, Member, MemberChanges, Page, Pagination } from '@demo/platform';
import { teamBaseQuery } from './teamBaseQuery';

type MemberUpdate = { id: number; changes: MemberChanges };

export const teamApi = createApi({
	reducerPath: 'teamApi',
	baseQuery: teamBaseQuery,
	endpoints: (build) => ({
		members: build.query<Page<'users', Member>, Pagination>({
			query: ({ limit, skip }) => ({ path: `/users?limit=${limit}&skip=${skip}` }),
		}),
		member: build.query<Member, string>({
			query: (id) => ({ path: `/users/${encodeURIComponent(id)}` }),
		}),
		memberCarts: build.query<Page<'carts', Cart>, number>({
			query: (userId) => ({ path: `/carts/user/${encodeURIComponent(userId)}` }),
		}),
		updateMember: build.mutation<Member, MemberUpdate>({
			query: ({ id, changes }) => ({ path: `/users/${encodeURIComponent(id)}`, method: 'PUT', body: changes }),
			onQueryStarted: async ({ id }, { dispatch, queryFulfilled }): Promise<void> => {
				await queryFulfilled.then(
					({ data }) => {
						dispatch(teamApi.util.upsertQueryEntries([{ endpointName: 'member', arg: String(id), value: data }]));
					},
					() => undefined,
				);
			},
		}),
	}),
});

export const { useMembersQuery, useMemberQuery, useMemberCartsQuery, useUpdateMemberMutation } = teamApi;
