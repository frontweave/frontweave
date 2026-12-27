import { DestroyRef, inject, type Signal } from '@angular/core';
import { Router } from '@angular/router';
import { injectFromApp } from '../angular/injectFromApp.js';
import { injectStore } from '../angular/injectStore.js';
import { NAVIGATOR } from '../angular/navigatorToken.js';
import { createLeaveGuard } from '../router/createLeaveGuard.js';
import { connectGuardRouter } from './guardRouter.js';

type LeaveGuardState = { isBlocked: Signal<boolean>; proceed(): void; cancel(): void };

export const injectLeaveGuard = (isDirty: () => boolean): LeaveGuardState => {
	const navigator = injectFromApp(NAVIGATOR, 'injectLeaveGuard');
	const router = inject(Router);
	const destroyRef = inject(DestroyRef);
	const guard = createLeaveGuard(navigator, isDirty);
	destroyRef.onDestroy(guard.connect());
	destroyRef.onDestroy(connectGuardRouter(router, guard));
	return { isBlocked: injectStore(guard.isBlocked), proceed: guard.proceed, cancel: guard.cancel };
};
