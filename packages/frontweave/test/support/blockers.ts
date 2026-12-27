import type { BlockedNavigation, NavigationUpdate } from '../../src/router/index.js';

export const trackedBlocker = (dirty = true) => {
	const state = { dirty };
	const asked: BlockedNavigation[] = [];
	const blocker = {
		isDirty: () => state.dirty,
		onBlocked: (navigation: BlockedNavigation) => void asked.push(navigation),
	};
	return { state, asked, blocker };
};

export const recorded = (target: { subscribe(listener: (update: NavigationUpdate) => void): () => void }) => {
	const updates: NavigationUpdate[] = [];
	target.subscribe((update) => updates.push(update));
	return updates;
};

export const unloadPrevented = () => {
	const event = new Event('beforeunload', { cancelable: true });
	window.dispatchEvent(event);
	return event.defaultPrevented;
};
