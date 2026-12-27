import { hasInjectionContext, inject, type InjectionKey } from 'vue';
import { createOutsideAppError } from '../app/createOutsideAppError.js';
import type { AppContext } from '../app/types.js';

export const appContextKey: InjectionKey<AppContext> = Symbol('frontweave');

export const useAppContext = (hook: string): AppContext => {
	const context = hasInjectionContext() ? inject(appContextKey, undefined) : undefined;
	if (context === undefined) {
		throw createOutsideAppError(hook);
	}
	return context;
};
