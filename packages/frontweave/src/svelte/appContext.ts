import { getContext } from 'svelte';
import { createOutsideAppError } from '../app/createOutsideAppError.js';
import type { AppContext } from '../app/types.js';

export const appContextKey = Symbol('frontweave');

const readAppContext = (hook: string): AppContext | undefined => {
	try {
		return getContext<AppContext | undefined>(appContextKey);
	} catch (error) {
		throw createOutsideAppError(hook, error);
	}
};

export const useAppContext = (hook: string): AppContext => {
	const context = readAppContext(hook);
	if (context === undefined) {
		throw createOutsideAppError(hook);
	}
	return context;
};
