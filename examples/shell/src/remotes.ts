import remoteDefinitions from 'virtual:mfe-flow/remotes';
import { createRemotes } from 'mfe-flow/runtime';

export const remotes = createRemotes(remoteDefinitions);

export const remoteEntries = [
	{ name: 'orders', label: 'Commandes' },
	{ name: 'stock', label: 'Stock' },
	{ name: 'billing', label: 'Facturation' },
	{ name: 'team', label: 'Équipe' },
] as const;
