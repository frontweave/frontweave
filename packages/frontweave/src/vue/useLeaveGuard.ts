import { getCurrentInstance, onScopeDispose, toValue, type MaybeRefOrGetter } from 'vue';
import type { Router } from 'vue-router';
import { createLeaveGuard } from '../router/createLeaveGuard.js';
import { useAppContext } from './appContext.js';
import { connectGuardRouter } from './guardRouter.js';
import { useStore } from './useStore.js';

const readRouter = (): Router | undefined => getCurrentInstance()?.appContext.config.globalProperties.$router;

export const useLeaveGuard = (isDirty: MaybeRefOrGetter<boolean>) => {
	const { navigator } = useAppContext('useLeaveGuard');
	const guard = createLeaveGuard(navigator, () => toValue(isDirty));
	onScopeDispose(guard.connect());
	const router = readRouter();
	if (router !== undefined) {
		onScopeDispose(connectGuardRouter(router, navigator, guard));
	}
	const isBlocked = useStore(guard.isBlocked);
	return { isBlocked, proceed: guard.proceed, cancel: guard.cancel };
};
