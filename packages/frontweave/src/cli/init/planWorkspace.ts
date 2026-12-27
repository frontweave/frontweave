import { basename, resolve } from 'node:path';
import { remoteTitle } from '../../config/index.js';
import type { GeneratedFile } from '../add/template/types.js';
import type { InitCommand } from '../command.js';
import type { CliIo } from '../io.js';
import { packageManagerFromUserAgent, type PackageManager } from '../packageManager.js';
import { ensureFolderForWorkspace, ensureNoWorkspaceAbove } from './ensureTarget.js';
import { frontweaveSpecifier } from '../frontweaveSpecifier.js';
import { renderWorkspaceFiles } from './template/workspace.js';
import { workspaceNameOf } from './workspaceName.js';

export type WorkspacePlan = {
	directory: string;
	changeDirectory: string | undefined;
	packageManager: PackageManager;
	files: GeneratedFile[];
};

export const planWorkspace = (command: InitCommand, io: CliIo): WorkspacePlan => {
	const cwd = resolve(io.cwd);
	const directory = resolve(cwd, command.folder);
	ensureFolderForWorkspace(directory, command.folder);
	ensureNoWorkspaceAbove(directory);
	const name = workspaceNameOf(command.folder, basename(directory));
	const packageManager = packageManagerFromUserAgent(io.userAgent);
	return {
		directory,
		changeDirectory: directory === cwd ? undefined : command.folder,
		packageManager,
		files: renderWorkspaceFiles({
			name,
			title: remoteTitle(name, command.title),
			packageManager,
			frontweave: frontweaveSpecifier(),
		}),
	};
};
