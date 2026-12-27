import type { MfeConfig } from '../../config/index.js';

const urlPort = (url: string | undefined): number[] => {
	if (url === undefined) {
		return [];
	}
	const port = new URL(url).port;
	return port === '' ? [] : [Number(port)];
};

export const nextRemotePort = (config: MfeConfig): number => {
	const remotes = Object.values(config.remotes);
	const ports = [config.shell.port, ...remotes.map(({ port }) => port)].filter(
		(port): port is number => port !== undefined,
	);
	const urls = [config.shell.url, ...remotes.map(({ url }) => url)];
	const reserved = new Set([...ports, ...urls.flatMap((url) => urlPort(url))]);
	let candidate = Math.max(...ports) + 1;
	while (reserved.has(candidate)) {
		candidate += 1;
	}
	return candidate;
};
