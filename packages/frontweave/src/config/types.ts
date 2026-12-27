export type AppConfig = { path: string; port: number; url?: string };

export type RemoteConfig = {
	path?: string;
	port?: number;
	url?: string;
	title?: string;
	exposes?: Record<string, string>;
};

export type MfeConfig = { shell: AppConfig; remotes: Record<string, RemoteConfig>; standalone?: string };

export type LoadedConfig = { file: string; root: string; config: MfeConfig };

export type FoundRemote = { name: string; remote: RemoteConfig };
