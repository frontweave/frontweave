import type { Navigator } from './types.js';

const isPrimaryClickWithoutModifier = (event: MouseEvent): boolean =>
	event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

const isLinkWithHref = (node: EventTarget): node is HTMLAnchorElement =>
	node instanceof HTMLAnchorElement && node.hasAttribute('href');

const findLink = (event: MouseEvent): HTMLAnchorElement | undefined => event.composedPath().find(isLinkWithHref);

const isHashOnlyChange = (link: HTMLAnchorElement): boolean =>
	link.pathname === window.location.pathname &&
	link.search === window.location.search &&
	link.hash !== window.location.hash;

const isNavigableLink = (link: HTMLAnchorElement): boolean =>
	(link.target === '' || link.target === '_self') &&
	!link.hasAttribute('download') &&
	link.origin === window.location.origin &&
	!isHashOnlyChange(link);

const linkPath = (link: HTMLAnchorElement): string => `${link.pathname}${link.search}${link.hash}`;

export const interceptLinks = (navigator: Navigator, target: Document | HTMLElement): (() => void) => {
	const onClick = (event: Event): void => {
		if (!(event instanceof MouseEvent) || event.defaultPrevented || !isPrimaryClickWithoutModifier(event)) {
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
