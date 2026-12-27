import { writeGeneratedFiles } from '../writeGeneratedFiles.js';
import type { InitCommand } from '../command.js';
import type { CliIo } from '../io.js';
import { nextSteps } from './nextSteps.js';
import { planWorkspace } from './planWorkspace.js';

export const runInit = async (command: InitCommand, io: CliIo, frontweave: string): Promise<number> => {
	const plan = planWorkspace(command, io, frontweave);
	const created = await writeGeneratedFiles(plan.directory, '', plan.files);
	for (const file of created) {
		io.log(`created ${file}`);
	}
	io.log('');
	io.log('Next steps:');
	for (const line of nextSteps(plan.changeDirectory, plan.packageManager)) {
		io.log(`  ${line}`);
	}
	return 0;
};
