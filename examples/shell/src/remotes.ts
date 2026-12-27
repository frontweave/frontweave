import type { Permission } from '@demo/platform';
import remoteDefinitions, { remoteList } from 'virtual:frontweave/remotes';
import type { RemoteName } from 'frontweave';
import { createRemotes } from 'frontweave/runtime';

export const remotes = createRemotes(remoteDefinitions);

export type RemoteEntry = { name: RemoteName; label: string; permission?: Permission };

const permissions: Partial<Record<RemoteName, Permission>> = { billing: 'billing.read' };

export const remoteEntries: readonly RemoteEntry[] = remoteList.map(({ name, title }) => ({
	name,
	label: title,
	permission: permissions[name],
}));
