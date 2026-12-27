import { inject, type InjectionToken } from '@angular/core';
import { createOutsideAppError } from '../app/createOutsideAppError.js';

export const injectFromApp = <Value>(token: InjectionToken<Value>, hook: string): Value => {
	try {
		return inject(token);
	} catch (error) {
		throw createOutsideAppError(hook, error);
	}
};
