import { lazy, Suspense, useState, type ComponentType, type LazyExoticComponent } from 'react';
import type { Remotes } from '../runtime/index.js';
import { DefaultRemoteError } from './DefaultRemoteError.js';
import { RemoteErrorBoundary } from './RemoteErrorBoundary.js';
import type { LazyRemoteOptions } from './types.js';

const loadExport = async <Props extends object>(
	remotes: Remotes,
	remote: string,
	module: string,
	exportName: string,
): Promise<ComponentType<Props>> => {
	const loadedModule = await remotes.load<Record<string, ComponentType<Props> | undefined>>(remote, module);
	const component = loadedModule[exportName];
	if (component === undefined) {
		throw new Error(`Remote ${remote}/${module} has no export "${exportName}"`);
	}
	return component;
};

export const lazyRemote = <Props extends object = object>(
	remotes: Remotes,
	remote: string,
	module: string,
	options: LazyRemoteOptions = {},
): ComponentType<Props> => {
	const exportName = options.exportName ?? 'default';
	const ErrorView = options.error ?? DefaultRemoteError;
	let remoteComponent: LazyExoticComponent<ComponentType<Props>> | undefined;

	const getRemoteComponent = (): LazyExoticComponent<ComponentType<Props>> => {
		remoteComponent ??= lazy(async () => ({
			default: await loadExport<Props>(remotes, remote, module, exportName),
		}));
		return remoteComponent;
	};

	const RemoteView = (props: Props) => {
		const [attempt, setAttempt] = useState(0);
		const retry = (): void => {
			remoteComponent = undefined;
			setAttempt((current) => current + 1);
		};
		const Component = getRemoteComponent();

		return (
			<RemoteErrorBoundary key={attempt} fallback={(error) => <ErrorView error={error} retry={retry} />}>
				<Suspense fallback={options.loading ?? null}>
					<Component {...props} />
				</Suspense>
			</RemoteErrorBoundary>
		);
	};

	return RemoteView;
};
