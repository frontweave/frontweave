import { onDestroy } from 'svelte';
import { createLeaveGuard } from '../router/createLeaveGuard.js';
import { useAppContext } from './appContext.js';
import { createStoreValue } from './createStoreValue.js';

export const useLeaveGuard = (isDirty: () => boolean) => {
	const { navigator } = useAppContext('useLeaveGuard');
	const guard = createLeaveGuard(navigator, isDirty);
	onDestroy(guard.connect());
	const blocked = createStoreValue(guard.isBlocked);
	return {
		get isBlocked(): boolean {
			return blocked.current;
		},
		proceed: guard.proceed,
		cancel: guard.cancel,
	};
};
