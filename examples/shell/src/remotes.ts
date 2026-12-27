import type { Permission } from '@demo/platform';
import remoteDefinitions from 'virtual:mfe-flow/remotes';
import { createRemotes } from 'mfe-flow/runtime';

export const remotes = createRemotes(remoteDefinitions);

export type RemoteEntry = { name: string; label: string; permission?: Permission };

export const remoteEntries: readonly RemoteEntry[] = [
	{ name: 'orders', label: 'Commandes' },
	{ name: 'stock', label: 'Stock' },
	{ name: 'billing', label: 'Facturation', permission: 'billing.read' },
	{ name: 'team', label: 'Équipe' },
];
