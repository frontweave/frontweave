import type { ComponentType, ReactNode } from 'react';
import type { Navigator } from '../router/types.js';
import type { Remotes } from '../runtime/index.js';

export type RemoteErrorProps = { error: unknown; retry: () => void };

export type LazyRemoteOptions = {
	exportName?: string;
	loading?: ReactNode;
	error?: ComponentType<RemoteErrorProps>;
};

export type RemoteAppViewProps = {
	remotes: Remotes;
	remote: string;
	module: string;
	navigator: Navigator;
	basePath: string;
	props?: object;
	loading?: ReactNode;
	error?: ComponentType<RemoteErrorProps>;
};
