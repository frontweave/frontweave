import type { NavigationBlocker } from './types.js';

export type Blockers = {
	add(blocker: NavigationBlocker): () => void;
	hasDirty(): boolean;
	isEmpty(): boolean;
	run(commit: () => void): void;
};

export const createBlockers = (): Blockers => {
	const registered = new Set<NavigationBlocker>();

	const findNextDirty = (passed: readonly NavigationBlocker[]): NavigationBlocker | undefined =>
		[...registered].find((blocker) => !passed.includes(blocker) && blocker.isDirty());

	const runFrom = (passed: readonly NavigationBlocker[], commit: () => void): void => {
		const dirty = findNextDirty(passed);
		if (dirty === undefined) {
			commit();
			return;
		}
		dirty.onBlocked({
			proceed: () => runFrom([...passed, dirty], commit),
			cancel: () => undefined,
		});
	};

	return {
		add: (blocker) => {
			registered.add(blocker);
			return () => {
				registered.delete(blocker);
			};
		},
		hasDirty: () => [...registered].some((blocker) => blocker.isDirty()),
		isEmpty: () => registered.size === 0,
		run: (commit) => runFrom([], commit),
	};
};
