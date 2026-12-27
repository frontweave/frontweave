import { run } from './run.js';

export const main = (argv: string[]): Promise<number> =>
	run(argv, {
		cwd: process.cwd(),
		userAgent: process.env.npm_config_user_agent,
		log: (line) => console.log(line),
		error: (line) => console.error(line),
	});
