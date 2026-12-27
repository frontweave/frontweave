import type { CliIo } from './io.js';

export const createProcessIo = (): CliIo => ({
	cwd: process.cwd(),
	userAgent: process.env.npm_config_user_agent,
	log: (line) => console.log(line),
	error: (line) => console.error(line),
});
