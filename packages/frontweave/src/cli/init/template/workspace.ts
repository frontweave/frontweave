import type { GeneratedFile } from '../../add/template/types.js';
import { platformFiles } from './platform.js';
import { rootFiles } from './root.js';
import { shellFiles } from './shell.js';
import type { WorkspaceInput } from './types.js';

export const renderWorkspaceFiles = (input: WorkspaceInput): GeneratedFile[] => [
	...rootFiles(input),
	...shellFiles(input),
	...platformFiles(input),
];
