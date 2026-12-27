import { parseInit } from '../../frontweave/src/cli/command.js';
import { CliError } from '../../frontweave/src/cli/errors.js';
import { runInit } from '../../frontweave/src/cli/init/runInit.js';
import type { CliIo } from '../../frontweave/src/cli/io.js';
import { reportCliErrors } from '../../frontweave/src/cli/reportCliErrors.js';

const USAGE = 'Usage: npm create frontweave@alpha <folder>';

const HELP_FLAGS: readonly string[] = ['--help', '-h'];

export const createWorkspace = async (argv: string[], io: CliIo, frontweaveVersion: string): Promise<number> => {
	if (argv.some((argument) => HELP_FLAGS.includes(argument))) {
		io.log(USAGE);
		return 0;
	}
	return reportCliErrors(io, () => {
		if (argv.length === 0) {
			throw new CliError(USAGE);
		}
		return runInit(parseInit(argv), io, frontweaveVersion);
	});
};
