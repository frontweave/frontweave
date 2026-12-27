import type { MfeConfig, LoadedConfig } from '../../config/index.js';
import { remoteTitle } from '../../config/index.js';
import type { AddCommand } from '../command.js';
import { frontweaveSpecifier } from '../frontweaveSpecifier.js';
import { addRemoteEntry } from './configEntry.js';
import { dependencySources } from './dependencySources.js';
import { requireFramework } from './frameworks.js';
import { readShellPackageName, remotePackageName } from './packageName.js';
import { nextRemotePort } from './nextPort.js';
import { buildRemoteFiles } from './template/registry.js';
import type { GeneratedFile, TemplateInput } from './template/types.js';
import { resolveVersion } from './versions.js';
import { ensureFolderAvailable, remoteFolder, validateRemoteName } from './validate.js';

export type RemotePlan = {
	name: string;
	folder: string;
	port: number;
	config: MfeConfig;
	files: GeneratedFile[];
};

export const planRemote = (command: AddCommand, loaded: LoadedConfig): RemotePlan => {
	const framework = requireFramework(command.frameworks);
	validateRemoteName(command.name, loaded.config);
	const folder = remoteFolder(command.name, command.path, loaded.config.shell.path);
	ensureFolderAvailable(loaded.root, folder);
	const port = nextRemotePort(loaded.config);
	const title = remoteTitle(command.name, command.title);
	const config = addRemoteEntry(loaded.config, command.name, { path: folder, port, title });
	const sources = [...dependencySources(loaded), { frontweave: frontweaveSpecifier() }];
	const input: TemplateInput = {
		name: command.name,
		packageName: remotePackageName(readShellPackageName(loaded), command.name),
		title,
		standalone: loaded.config.standalone,
		frontweaveWorkspace: resolveVersion('frontweave', sources).startsWith('workspace:'),
	};
	return {
		name: command.name,
		folder,
		port,
		config,
		files: buildRemoteFiles(framework, input, sources),
	};
};
