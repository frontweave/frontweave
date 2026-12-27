export class RemoteLoadError extends Error {
	remote: string;
	module: string;

	constructor(remote: string, module: string, cause: unknown) {
		super(`Failed to load ${remote}/${module}`, { cause });
		this.remote = remote;
		this.module = module;
	}
}
