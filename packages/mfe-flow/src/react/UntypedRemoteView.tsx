import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { mountRemoteApp } from '../app/mountRemoteApp.js';
import type { RemoteAppMount } from '../app/types.js';
import { DefaultRemoteError } from './DefaultRemoteError.js';
import { loadRemoteApp } from './loadRemoteApp.js';
import { shallowEqual } from './shallowEqual.js';
import type { RemoteViewOptions } from './types.js';

export type UntypedRemoteViewProps = RemoteViewOptions & { remote: string; module: string; props?: object };

type MountStatus = { kind: 'loading' } | { kind: 'ready' } | { kind: 'failed'; error: unknown };

const LOADING: MountStatus = { kind: 'loading' };
const NO_PROPS: object = {};

export const UntypedRemoteView = ({
	remotes,
	remote,
	module,
	navigator,
	platform,
	basePath,
	props = NO_PROPS,
	onPopupOpenChange,
	loading = null,
	error: ErrorView = DefaultRemoteError,
}: UntypedRemoteViewProps) => {
	const containerRef = useRef<HTMLDivElement>(null);
	const mountRef = useRef<RemoteAppMount<object> | undefined>(undefined);
	const propsRef = useRef<object>(props);
	const onPopupOpenChangeRef = useRef(onPopupOpenChange);
	const [attempt, setAttempt] = useState(0);
	const [status, setStatus] = useState<MountStatus>(LOADING);

	useLayoutEffect(() => {
		onPopupOpenChangeRef.current = onPopupOpenChange;
	});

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
			onPopupOpenChange: (open) => onPopupOpenChangeRef.current?.(open),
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
