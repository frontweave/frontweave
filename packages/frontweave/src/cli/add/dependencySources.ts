import type { LoadedConfig } from '../../config/index.js';
import { declaredDependencies, type Dependencies } from '../resolve.js';
import { appDirectory, shellDirectory, listRemotes } from '../workspace.js';

export const dependencySources = (loaded: LoadedConfig): Dependencies[] => [
	declaredDependencies(shellDirectory(loaded)),
	...listRemotes(loaded).flatMap(({ remote }) =>
		remote.path === undefined ? [] : [declaredDependencies(appDirectory(loaded, remote.path))],
	),
];
