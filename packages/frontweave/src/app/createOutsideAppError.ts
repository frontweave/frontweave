export const createOutsideAppError = (hook: string, cause?: unknown): Error =>
	new Error(`${hook} must be called inside an app mounted by frontweave`, { cause });
