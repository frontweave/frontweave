import { useEffect, useRef, useState } from 'react';
import { mountRemoteApp } from '../app/mountRemoteApp.js';
import type { RemoteAppMount } from '../app/types.js';
import { DefaultRemoteError } from './DefaultRemoteError.js';
import { loadRemoteApp } from './loadRemoteApp.js';
import { shallowEqual } from './shallowEqual.js';
import type { RemoteAppViewComponent, RemoteViewOptions } from './types.js';

type UntypedRemoteViewProps = RemoteViewOptions & { remote: string; module: string; props?: object };

type MountStatus = { kind: 'loading' } | { kind: 'ready' } | { kind: 'failed'; error: unknown };

const LOADING: MountStatus = { kind: 'loading' };
const NO_PROPS: object = {};

const UntypedRemoteView = ({
	remotes,
	remote,
	module,
	navigator,
	platform,
	basePath,
	props = NO_PROPS,
	loading = null,
	error: ErrorView = DefaultRemoteError,
}: UntypedRemoteViewProps) => {
	const containerRef = useRef<HTMLDivElement>(null);
	const mountRef = useRef<RemoteAppMount<object> | undefined>(undefined);
	const propsRef = useRef<object>(props);
	const [attempt, setAttempt] = useState(0);
	const [status, setStatus] = useState<MountStatus>(LOADING);

	useEffect(() => {
		const container = containerRef.current;
		if (container === null) {
			return;
		}
		setStatus(LOADING);
		const mount = mountRemoteApp<object>({
			container,
			load: () => loadRemoteApp(remotes, remote, module),
			navigator: navigator.scope(basePath),
			platform,
			props: propsRef.current,
			onReady: () => setStatus({ kind: 'ready' }),
			onError: (error) => setStatus({ kind: 'failed', error }),
		});
		mountRef.current = mount;
		return () => {
			mountRef.current = undefined;
			mount.unmount();
		};
	}, [remotes, remote, module, navigator, platform, basePath, attempt]);

	useEffect(() => {
		if (shallowEqual(propsRef.current, props)) {
			return;
		}
		propsRef.current = props;
		mountRef.current?.update(props);
	}, [props]);

	const retry = (): void => {
		setAttempt((current) => current + 1);
	};

	return (
		<>
			{status.kind === 'loading' && loading}
			{status.kind === 'failed' && <ErrorView error={status.error} retry={retry} />}
			<div ref={containerRef} />
		</>
	);
};

export const RemoteAppView: RemoteAppViewComponent = UntypedRemoteView;
