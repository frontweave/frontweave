import type { Blockers } from './createBlockers.js';

export type UnloadGuard = { sync(): void; dispose(): void };

export const createUnloadGuard = (blockers: Blockers): UnloadGuard => {
	let listening = false;

	const onBeforeUnload = (event: BeforeUnloadEvent): void => {
		if (blockers.hasDirty()) {
			event.preventDefault();
		}
	};

	const setListening = (next: boolean): void => {
		if (next === listening) {
			return;
		}
		listening = next;
		if (next) {
			window.addEventListener('beforeunload', onBeforeUnload);
		} else {
			window.removeEventListener('beforeunload', onBeforeUnload);
		}
	};

	return {
		sync: () => setListening(!blockers.isEmpty()),
		dispose: () => setListening(false),
	};
};
