import { writeFile } from 'node:fs/promises';
import type { LoadedConfig } from '../../config/index.js';
import type { AddCommand } from '../command.js';
import { renderJson } from '../json.js';
import type { CliIo } from '../io.js';
import { detectPackageManager } from '../packageManager.js';
import { planRemote } from './planRemote.js';
import { writeRemoteFiles } from './writeRemoteFiles.js';

export const runAdd = async (command: AddCommand, io: CliIo, loaded: LoadedConfig): Promise<number> => {
	const plan = planRemote(command, loaded);
	const created = await writeRemoteFiles(loaded.root, plan.folder, plan.files);
	await writeFile(loaded.file, renderJson(plan.config));
	for (const file of created) {
		io.log(`created ${file}`);
	}
	io.log(`added ${plan.name} to mfe.json on port ${plan.port}`);
	const packageManager = detectPackageManager(loaded.root);
	io.log('');
	io.log('Next steps:');
	io.log(`  ${packageManager} install`);
	io.log(`  ${packageManager} exec mfe dev ${plan.name}`);
	io.log(`  open http://localhost:${loaded.config.shell.port}/${plan.name}`);
	return 0;
};
