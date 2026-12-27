const isPrimaryClickWithoutModifier = (event: MouseEvent): boolean =>
	event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

export const isPlainLinkClick = (event: Event): event is MouseEvent =>
	event instanceof MouseEvent && !event.defaultPrevented && isPrimaryClickWithoutModifier(event);

const isLinkWithHref = (node: EventTarget): node is HTMLAnchorElement =>
	node instanceof HTMLAnchorElement && node.hasAttribute('href');

export const findLink = (event: MouseEvent): HTMLAnchorElement | undefined =>
	event.composedPath().find(isLinkWithHref);

export const isSameTabLink = (link: HTMLAnchorElement): boolean =>
	(link.target === '' || link.target === '_self') && !link.hasAttribute('download');

export const linkPath = (link: HTMLAnchorElement): string => `${link.pathname}${link.search}${link.hash}`;
