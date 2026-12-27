import type { Router } from 'vue-router';
import type { LeaveGuard } from '../router/createLeaveGuard.js';
import type { Navigator } from '../router/types.js';

export const connectGuardRouter = (router: Router, navigator: Navigator, guard: LeaveGuard): (() => void) => {
	let settledPath = navigator.path;
	const removeAfterEach = router.afterEach(() => {
		settledPath = navigator.path;
	});
	const removeBeforeEach = router.beforeEach((to, from) => {
		const isInternal = navigator.path === settledPath;
		if (!isInternal || to.path === from.path || !guard.isDirty()) {
			return true;
		}
		return new Promise<boolean>((resolve) => {
			guard.intercept({ proceed: () => resolve(true), cancel: () => resolve(false) });
		});
	});
	return () => {
		removeAfterEach();
		removeBeforeEach();
	};
};
