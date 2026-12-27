import { versionsOf } from '../../add/template/packageJson.js';
import type { PackageManager } from '../../packageManager.js';
import type { WorkspaceInput } from './types.js';

export const workspaceVersions = (input: WorkspaceInput, names: readonly string[]): Record<string, string> =>
	versionsOf(names, [{ frontweave: input.frontweave }]);

export const internalVersion = (packageManager: PackageManager): string => (packageManager === 'pnpm' ? 'workspace:*' : '*');
