import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { createOutsideAppError } from '../app/createOutsideAppError.js';
import { createLeaveGuard } from '../router/createLeaveGuard.js';
import type { Navigator } from '../router/types.js';
import { useOptionalAppContext } from './appContext.js';
import { useStore } from './useStore.js';

type LeaveGuardOptions = { navigator?: Navigator };

type LeaveGuardState = { isBlocked: boolean; proceed(): void; cancel(): void };

const useGuardNavigator = (navigator: Navigator | undefined): Navigator => {
	const context = useOptionalAppContext();
	const resolved = navigator ?? context?.navigator;
	if (resolved === undefined) {
		throw createOutsideAppError('useLeaveGuard');
	}
	return resolved;
};

export const useLeaveGuard = (isDirty: boolean, options: LeaveGuardOptions = {}): LeaveGuardState => {
	const navigator = useGuardNavigator(options.navigator);
	const isDirtyRef = useRef(isDirty);
	useLayoutEffect(() => {
		isDirtyRef.current = isDirty;
	});
	const guard = useMemo(() => createLeaveGuard(navigator, () => isDirtyRef.current), [navigator]);
	useEffect(() => guard.connect(), [guard]);
	const isBlocked = useStore(guard.isBlocked);
	return { isBlocked, proceed: guard.proceed, cancel: guard.cancel };
};
