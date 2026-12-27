import type { Issues } from './fields.js';
import type { AppConfig, RemoteConfig } from './types.js';

type PortOwner = { owner: string; port: number | undefined };

const ownersOf = (shell: AppConfig | undefined, remotes: Record<string, RemoteConfig>): PortOwner[] => [
	{ owner: 'shell', port: shell?.port },
	...Object.entries(remotes).map(([name, remote]): PortOwner => ({ owner: `remotes.${name}`, port: remote.port })),
];

export const checkPorts = (shell: AppConfig | undefined, remotes: Record<string, RemoteConfig>, issues: Issues): void => {
	const byPort = new Map<number, string[]>();
	for (const { owner, port } of ownersOf(shell, remotes)) {
		if (port !== undefined) {
			byPort.set(port, [...(byPort.get(port) ?? []), owner]);
		}
	}
	for (const [port, owners] of byPort) {
		if (owners.length > 1) {
			issues.push(`port ${port} is used by ${owners.join(', ')}: each app needs its own port`);
		}
	}
};
