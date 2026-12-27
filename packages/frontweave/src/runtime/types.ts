export type RemoteDefinition = { url: string };

export type RemoteDefinitions = Record<string, RemoteDefinition>;

export type RemotesOptions = { retries?: number; retryDelayMs?: number };

export type Remotes = { load<Module>(remote: string, module: string): Promise<Module> };
