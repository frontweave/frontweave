import type { Blockers } from './createBlockers.js';
import { leavesPathname } from './paths.js';
import type { NavigateOptions } from './types.js';

export const runNavigation = (
	blockers: Blockers,
	from: string,
	to: string,
	options: NavigateOptions | undefined,
	perform: () => void,
): void => {
	if (options?.force === true || !leavesPathname(from, to)) {
		perform();
		return;
	}
	blockers.run(perform);
};
