import type { Breadcrumb, Member } from '@demo/platform';
import type { Navigator } from 'frontweave/router';
import { memberName } from './member';

export const memberBreadcrumbs = (navigator: Navigator, member: Member, ...trail: Breadcrumb[]): Breadcrumb[] => [
	{ label: 'Équipe', href: navigator.createHref('/') },
	{ label: memberName(member), href: navigator.createHref(`/${member.id}`) },
	...trail,
];
