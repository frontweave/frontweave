import { findLink, isPlainLinkClick, isSameTabLink, linkPath } from './linkClicks.js';
import type { Navigator } from './types.js';

const isHashOnlyChange = (link: HTMLAnchorElement): boolean =>
	link.pathname === window.location.pathname &&
	link.search === window.location.search &&
	link.hash !== window.location.hash;

const isNavigableLink = (link: HTMLAnchorElement): boolean =>
	isSameTabLink(link) && link.origin === window.location.origin && !isHashOnlyChange(link);

export const interceptLinks = (navigator: Navigator, target: Document | HTMLElement): (() => void) => {
	const onClick = (event: Event): void => {
		if (!isPlainLinkClick(event)) {
			return;
		}
		const link = findLink(event);
		if (link === undefined || !isNavigableLink(link)) {
			return;
		}
		event.preventDefault();
		navigator.push(linkPath(link));
	};
	const eventTarget: EventTarget = target;
	eventTarget.addEventListener('click', onClick);
	return () => {
		eventTarget.removeEventListener('click', onClick);
	};
};
