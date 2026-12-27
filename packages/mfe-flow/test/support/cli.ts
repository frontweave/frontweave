import { run } from '../../src/cli/run.js';

export const runCli = async (argv: string[], cwd: string) => {
	const lines: string[] = [];
	const collect = (line: string) => {
		lines.push(...line.split('\n'));
	};
	const code = await run(argv, { cwd, log: collect, error: collect });
	return { code, lines, output: lines.join('\n') };
};
