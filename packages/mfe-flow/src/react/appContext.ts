import { createContext, useContext } from 'react';
import { createOutsideAppError } from '../app/createOutsideAppError.js';
import type { AppContext } from '../app/types.js';

export const ReactAppContext = createContext<AppContext | undefined>(undefined);

export const useAppContext = (hook: string): AppContext => {
	const context = useContext(ReactAppContext);
	if (context === undefined) {
		throw createOutsideAppError(hook);
	}
	return context;
};
