import type { ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { createIdPrefix } from '../app/createIdPrefix.js';
import type { AppContext, RemoteApp } from '../app/types.js';
import type { Navigator } from '../router/types.js';
import { ReactAppContext } from './appContext.js';

export const defineReactApp = <Props extends object>(
	Component: ComponentType<Props & { navigator: Navigator }>,
): RemoteApp<Props> => ({
	mount({ element, navigator, platform, portalContainer, props, onError }) {
		const root = createRoot(element, {
			identifierPrefix: createIdPrefix(),
			onUncaughtError: (error: unknown) => onError(error),
		});
		const appContext: AppContext = { platform, navigator, portalContainer };
		const render = (current: Props): void => {
			root.render(
				<ReactAppContext.Provider value={appContext}>
					<Component {...current} navigator={navigator} />
				</ReactAppContext.Provider>,
			);
		};
		render(props);
		return {
			update: render,
			unmount: () => {
				queueMicrotask(() => root.unmount());
			},
		};
	},
});
