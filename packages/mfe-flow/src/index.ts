declare global {
	namespace MfeFlow {
		interface Register {}
	}
}

export type RegisteredPlatform = MfeFlow.Register extends { platform: infer Platform } ? Platform : unknown;

export type RegisteredRemotes = MfeFlow.Register extends { remotes: infer Remotes }
	? Remotes
	: Record<string, Record<string, object>>;

export type RemoteName = keyof RegisteredRemotes & string;

export type RemoteModule<Remote extends RemoteName> = keyof RegisteredRemotes[Remote] & string;

export type RemoteProps<Remote extends RemoteName, Module extends RemoteModule<Remote>> =
	RegisteredRemotes[Remote][Module] & object;
