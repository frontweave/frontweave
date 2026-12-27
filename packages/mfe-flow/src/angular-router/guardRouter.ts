import { NavigationStart, type Router } from '@angular/router';
import type { LeaveGuard } from '../router/createLeaveGuard.js';
import { pathnameOf } from '../router/paths.js';

export const connectGuardRouter = (router: Router, guard: LeaveGuard): (() => void) => {
	let passing = false;
	const subscription = router.events.subscribe((event) => {
		if (!(event instanceof NavigationStart)) {
			return;
		}
		if (passing) {
			passing = false;
			return;
		}
		const navigation = router.currentNavigation();
		if (
			navigation === null ||
			navigation.trigger !== 'imperative' ||
			pathnameOf(event.url) === pathnameOf(router.url) ||
			!guard.isDirty()
		) {
			return;
		}
		navigation.abort();
		guard.intercept({
			proceed: () => {
				passing = true;
				void router.navigateByUrl(navigation.initialUrl, navigation.extras);
			},
			cancel: () => undefined,
		});
	});
	return () => {
		subscription.unsubscribe();
	};
};
