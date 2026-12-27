export type PortalContainer = { element: HTMLElement; remove(): void };

const HOST_DIALOG = '[role="dialog"], [role="alertdialog"]';

const findPortalParent = (container: HTMLElement): HTMLElement =>
	container.closest<HTMLElement>(HOST_DIALOG) ?? document.body;

const watchPopups = (element: HTMLElement, onPopupOpenChange: (open: boolean) => void): (() => void) => {
	let open = false;
	const report = (next: boolean): void => {
		if (next !== open) {
			open = next;
			onPopupOpenChange(next);
		}
	};
	const observer = new MutationObserver(() => report(element.childElementCount > 0));
	observer.observe(element, { childList: true });
	return () => {
		observer.disconnect();
		report(false);
	};
};

export const createPortalContainer = (
	container: HTMLElement,
	onPopupOpenChange: (open: boolean) => void = () => undefined,
): PortalContainer => {
	const element = document.createElement('div');
	element.dataset.mfePortal = '';
	findPortalParent(container).append(element);
	const stopWatching = watchPopups(element, onPopupOpenChange);
	return {
		element,
		remove: () => {
			stopWatching();
			element.remove();
		},
	};
};
