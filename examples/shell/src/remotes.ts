import type { Permission } from '@demo/platform';
import remoteDefinitions, { remoteList } from 'virtual:mfe-flow/remotes';
import type { RemoteName } from 'mfe-flow';
import { createRemotes } from 'mfe-flow/runtime';

export const remotes = createRemotes(remoteDefinitions);

export type RemoteEntry = { name: RemoteName; label: string; permission?: Permission };

const permissions: Partial<Record<RemoteName, Permission>> = { billing: 'billing.read' };

export const remoteEntries: readonly RemoteEntry[] = remoteList.map(({ name, title }) => ({
	name,
	label: title,
	permission: permissions[name],
}));
