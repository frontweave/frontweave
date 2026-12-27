export type HostRemote = { url: string; localUrl?: string };

export type HostOptions = {
	name: string;
	remotes: Record<string, HostRemote>;
	shared: string[];
	localRemotes?: string[];
};

export type RemoteOptions = {
	name: string;
	exposes: Record<string, string>;
	shared: string[];
};

export type ConfigOptions = { shared?: string[] };
