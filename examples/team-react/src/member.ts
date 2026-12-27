import type { Member } from '@demo/platform';

export type MemberNavigationState = { member: Member };

const MEMBER_ID_PATTERN = /^\d+$/;

export const isMemberId = (value: string): boolean => MEMBER_ID_PATTERN.test(value);

export const memberName = ({ firstName, lastName }: Pick<Member, 'firstName' | 'lastName'>): string =>
	`${firstName} ${lastName}`;

const isMemberNavigationState = (state: unknown): state is MemberNavigationState =>
	typeof state === 'object' &&
	state !== null &&
	'member' in state &&
	typeof state.member === 'object' &&
	state.member !== null;

export const readSavedMember = (state: unknown): Member | undefined =>
	isMemberNavigationState(state) ? state.member : undefined;
