export interface Register {}

export type RegisteredPlatform = Register extends { platform: infer Platform } ? Platform : unknown;

export type RegisteredRemotes = Register extends { remotes: infer Remotes }
	? Remotes
	: Record<string, Record<string, object>>;

export type RemoteName = keyof RegisteredRemotes & string;

export type RemoteModule<Remote extends RemoteName> = keyof RegisteredRemotes[Remote] & string;

export type RemoteProps<Remote extends RemoteName, Module extends RemoteModule<Remote>> =
	RegisteredRemotes[Remote][Module] & object;
