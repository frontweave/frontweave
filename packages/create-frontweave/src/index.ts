import { createProcessIo } from '../../frontweave/src/cli/processIo.js';
import { createWorkspace } from './createWorkspace.js';

export const main = (argv: string[]): Promise<number> => createWorkspace(argv, createProcessIo(), FRONTWEAVE_VERSION);
