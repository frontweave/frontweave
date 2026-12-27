import { findLink, isPlainLinkClick, isSameTabLink } from './linkClicks.js';
import type { Navigator } from './types.js';

const WIDGET_HREF_PREFIX = '#/';

const hrefOf = (link: HTMLAnchorElement): string => link.getAttribute('href') ?? '';

const isWidgetLink = (link: HTMLAnchorElement): boolean =>
	isSameTabLink(link) && hrefOf(link).startsWith(WIDGET_HREF_PREFIX);

export const interceptWidgetLinks = (navigator: Navigator, target: HTMLElement): (() => void) => {
	const onClick = (event: Event): void => {
		if (!isPlainLinkClick(event)) {
			return;
		}
		const link = findLink(event);
		if (link === undefined || !isWidgetLink(link)) {
			return;
		}
		event.preventDefault();
		navigator.push(hrefOf(link).slice('#'.length));
	};
	target.addEventListener('click', onClick);
	return () => {
		target.removeEventListener('click', onClick);
	};
};
