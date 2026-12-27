import type { LoadedConfig, RemoteConfig } from '../../config/index.js';
import { appDirectory, listRemotes, shellDirectory, type ListedRemote } from '../workspace.js';

export type ShellTarget = { role: 'shell'; name: string; directory: string };
export type RemoteTarget = { role: 'remote'; name: string; directory: string; remote: RemoteConfig };
export type AppTarget = ShellTarget | RemoteTarget;

export type RuleContext = { shell: ShellTarget; installCommand: string };

export const shellTarget = (loaded: LoadedConfig): ShellTarget => ({
	role: 'shell',
	name: 'shell',
	directory: shellDirectory(loaded),
});

const remoteTargetOf = (loaded: LoadedConfig, { name, remote }: ListedRemote): RemoteTarget | undefined =>
	remote.path === undefined
		? undefined
		: { role: 'remote', name, directory: appDirectory(loaded, remote.path), remote };

export const remoteTargets = (loaded: LoadedConfig): RemoteTarget[] =>
	listRemotes(loaded).flatMap((listed) => remoteTargetOf(loaded, listed) ?? []);
