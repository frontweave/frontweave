import type { ComponentType, ReactElement, ReactNode } from 'react';
import type { PlatformOption } from '../app/types.js';
import type { RemoteModule, RemoteName, RemoteProps } from '../index.js';
import type { Navigator } from '../router/types.js';
import type { Remotes } from '../runtime/index.js';

export type RemoteErrorProps = { error: unknown; retry: () => void };

export type LazyRemoteOptions = {
	exportName?: string;
	loading?: ReactNode;
	error?: ComponentType<RemoteErrorProps>;
};

type RemoteBaseOptions = PlatformOption & {
	remotes: Remotes;
	navigator: Navigator;
	onPopupOpenChange?: (open: boolean) => void;
	loading?: ReactNode;
	error?: ComponentType<RemoteErrorProps>;
};

export type RemoteViewOptions = RemoteBaseOptions & { basePath: string };

export type RemoteWidgetOptions = RemoteBaseOptions & { initialPath?: string };

type RemoteTarget<Remote extends RemoteName, Module extends RemoteModule<Remote>> = {
	remote: Remote;
	module: Module;
	props?: RemoteProps<Remote, Module>;
};

type RequiredPropsOption<Props extends object> = [Props] extends [never]
	? unknown
	: Record<never, never> extends Props
		? unknown
		: { props: Props };

export type RemoteAppViewProps<
	Remote extends RemoteName = RemoteName,
	Module extends RemoteModule<Remote> = RemoteModule<Remote>,
> = RemoteViewOptions & RemoteTarget<Remote, Module> & RequiredPropsOption<RemoteProps<Remote, Module>>;

export type RemoteAppViewComponent = <Remote extends RemoteName, Module extends RemoteModule<Remote>>(
	props: RemoteAppViewProps<Remote, Module>,
) => ReactElement;

export type RemoteWidgetProps<
	Remote extends RemoteName = RemoteName,
	Module extends RemoteModule<Remote> = RemoteModule<Remote>,
> = RemoteWidgetOptions & RemoteTarget<Remote, Module> & RequiredPropsOption<RemoteProps<Remote, Module>>;

export type RemoteWidgetComponent = <Remote extends RemoteName, Module extends RemoteModule<Remote>>(
	props: RemoteWidgetProps<Remote, Module>,
) => ReactElement;
