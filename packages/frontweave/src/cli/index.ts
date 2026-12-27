import { createProcessIo } from './processIo.js';
import { run } from './run.js';

export const main = (argv: string[]): Promise<number> => run(argv, createProcessIo());
