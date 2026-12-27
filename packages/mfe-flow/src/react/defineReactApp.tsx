import type { ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import type { RemoteApp } from '../app/types.js';
import type { Navigator } from '../router/types.js';

export const defineReactApp = <Props extends object>(
	Component: ComponentType<Props & { navigator: Navigator }>,
): RemoteApp<Props> => ({
	mount({ element, navigator, props, onError }) {
		const root = createRoot(element, { onUncaughtError: (error: unknown) => onError(error) });
		const render = (current: Props): void => {
			root.render(<Component {...current} navigator={navigator} />);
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
