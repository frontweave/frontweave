import { findPackageManifest } from '../../resolve.js';
import type { Problem } from '../problem.js';
import type { AppTarget } from '../targets.js';

export const checkInstalled = (target: AppTarget, installCommand: string): Problem[] =>
	findPackageManifest(target.directory, 'vite') === undefined
		? [
				{
					level: 'error',
					app: target.name,
					message: `dependencies are not installed: vite cannot be resolved from ${target.directory}`,
					fix: `run "${installCommand}" at the workspace root`,
				},
			]
		: [];
