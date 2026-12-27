import { run } from './run.js';

export const main = (argv: string[]): Promise<number> =>
	run(argv, {
		cwd: process.cwd(),
		log: (line) => console.log(line),
		error: (line) => console.error(line),
	});
