import { createRevocableNavigator } from '../router/createRevocableNavigator.js';
import { createPortalContainer } from './createPortalContainer.js';
import type { MountedApp, MountRemoteAppOptions, RemoteAppMount } from './types.js';

export const mountRemoteApp = <Props extends object>(options: MountRemoteAppOptions<Props>): RemoteAppMount<Props> => {
	const element = document.createElement('div');
	options.container.append(element);
	const portal = createPortalContainer(options.container, options.onPopupOpenChange);
	const { navigator, revoke } = createRevocableNavigator(options.navigator);
	let latestProps = options.props;
	let mounted: MountedApp<Props> | undefined;
	let closed = false;

	const close = (): void => {
		closed = true;
		revoke();
		element.remove();
		portal.remove();
		const app = mounted;
		mounted = undefined;
		void app?.unmount();
	};

	const fail = (error: unknown): void => {
		if (closed) {
			return;
		}
		close();
		options.onError(error);
	};

	const start = async (): Promise<void> => {
		const remoteApp = await options.load();
		if (closed) {
			return;
		}
		const mountProps = latestProps;
		const instance = await remoteApp.mount({
			element,
			navigator,
			platform: options.platform,
			portalContainer: portal.element,
			props: mountProps,
			onError: (error) => {
				if (!closed) {
					options.onError(error);
				}
			},
		});
		if (closed) {
			await instance.unmount();
			return;
		}
		mounted = instance;
		if (latestProps !== mountProps) {
			instance.update(latestProps);
		}
		options.onReady();
	};

	void start().catch(fail);

	return {
		update: (props) => {
			latestProps = props;
			mounted?.update(props);
		},
		unmount: () => {
			if (!closed) {
				close();
			}
		},
	};
};
