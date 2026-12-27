import { createBrowserNavigator } from '../router/createBrowserNavigator.js';
import { interceptLinks } from '../router/interceptLinks.js';
import { mountRemoteApp } from './mountRemoteApp.js';
import type { RemoteApp, RemoteAppMount, StandaloneOptions } from './types.js';

const ROOT_ID = 'root';

const defaultOnError = (error: unknown): void => {
	console.error(error);
};

const resolveContainer = (container: HTMLElement | undefined): HTMLElement => {
	const resolved = container ?? document.getElementById(ROOT_ID);
	if (resolved === null) {
		throw new Error(`mountStandalone: no container: add an element with id "${ROOT_ID}" or pass options.container`);
	}
	return resolved;
};

export const mountStandalone = <Props extends object>(
	app: RemoteApp<Props>,
	options: StandaloneOptions<Props> = {},
): RemoteAppMount<Props> => {
	const container = resolveContainer(options.container);
	const navigator = createBrowserNavigator();
	interceptLinks(navigator, document);
	return mountRemoteApp<Props>({
		container,
		load: () => Promise.resolve(app),
		navigator,
		platform: options.platform,
		props: options.props ?? ({} as Props),
		onReady: () => undefined,
		onError: options.onError ?? defaultOnError,
	});
};
