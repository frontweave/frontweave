import { runAdd } from './add/runAdd.js';
import { parseCommand, type Command } from './command.js';
import { CliError } from './errors.js';
import type { CliIo } from './io.js';
import { runCheck } from './check/runCheck.js';
import { runDev } from './dev/runDev.js';
import { runInit } from './init/runInit.js';
import { USAGE_LINES } from './usage.js';
import { loadWorkspace } from './workspace.js';

const execute = async (command: Command, io: CliIo): Promise<number> => {
	if (command.kind === 'help') {
		for (const line of USAGE_LINES) {
			io.log(line);
		}
		return 0;
	}
	if (command.kind === 'init') {
		return runInit(command, io);
	}
	const loaded = loadWorkspace(io.cwd);
	switch (command.kind) {
		case 'dev':
			return runDev(command.names, io, loaded);
		case 'check':
			return runCheck(command.offline, io, loaded);
		case 'add':
			return runAdd(command, io, loaded);
	}
};

export const run = async (argv: string[], io: CliIo): Promise<number> => {
	try {
		return await execute(parseCommand(argv), io);
	} catch (error) {
		if (error instanceof CliError) {
			io.error(error.message);
			return 1;
		}
		throw error;
	}
};
