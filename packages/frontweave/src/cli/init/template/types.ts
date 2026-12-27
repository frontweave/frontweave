import type { PackageManager } from '../../packageManager.js';

export type WorkspaceInput = {
	name: string;
	title: string;
	packageManager: PackageManager;
	frontweave: string;
};
