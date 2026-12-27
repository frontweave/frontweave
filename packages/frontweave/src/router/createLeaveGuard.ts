import { createStore } from '../store/createStore.js';
import type { ReadableStore } from '../store/types.js';
import type { BlockedNavigation, Navigator } from './types.js';

export type LeaveGuard = {
	isBlocked: ReadableStore<boolean>;
	isDirty(): boolean;
	intercept(navigation: BlockedNavigation): void;
	proceed(): void;
	cancel(): void;
	connect(): () => void;
};

export const createLeaveGuard = (navigator: Navigator, isDirty: () => boolean): LeaveGuard => {
	const blocked = createStore(false);
	let waiting: BlockedNavigation | undefined;

	const settle = (): BlockedNavigation | undefined => {
		const navigation = waiting;
		waiting = undefined;
		blocked.set(false);
		return navigation;
	};

	const intercept = (navigation: BlockedNavigation): void => {
		waiting?.cancel();
		waiting = navigation;
		blocked.set(true);
	};

	return {
		isBlocked: blocked,
		isDirty,
		intercept,
		proceed: () => {
			settle()?.proceed();
		},
		cancel: () => {
			settle()?.cancel();
		},
		connect: () => {
			const removeBlocker = navigator.block({ isDirty, onBlocked: intercept });
			return () => {
				removeBlocker();
				settle()?.cancel();
			};
		},
	};
};
