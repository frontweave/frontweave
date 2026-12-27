import { run } from '../../src/cli/run.js';

export const runCli = async (argv: string[], cwd: string, userAgent?: string) => {
	const lines: string[] = [];
	const collect = (line: string) => {
		lines.push(...line.split('\n'));
	};
	const code = await run(argv, { cwd, log: collect, error: collect, userAgent });
	return { code, lines, output: lines.join('\n') };
};
