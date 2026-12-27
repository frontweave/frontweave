import { LocationStrategy } from '@angular/common';
import { inputBinding, signal, type Type } from '@angular/core';
import { createApplication } from '@angular/platform-browser';
import type { RemoteApp } from '../app/index.js';
import type { Navigator } from '../router/index.js';
import { NavigatorLocationStrategy } from './navigatorLocationStrategy.js';
import { NAVIGATOR } from './navigatorToken.js';
import { PLATFORM } from './platformToken.js';
import { PORTAL_CONTAINER } from './portalContainerToken.js';
import type { AngularAppOptions } from './types.js';

const createNavigatorLocationStrategy = (navigator: Navigator): NavigatorLocationStrategy =>
	new NavigatorLocationStrategy(navigator);

export const defineAngularApp = <Props extends object>(
	component: Type<unknown>,
	options: AngularAppOptions = {},
): RemoteApp<Props> => ({
	mount: async ({ element, navigator, platform, portalContainer, props }) => {
		const appRef = await createApplication({
			providers: [
				...(options.providers ?? []),
				{ provide: NAVIGATOR, useValue: navigator },
				{ provide: PLATFORM, useValue: platform },
				{ provide: PORTAL_CONTAINER, useValue: portalContainer },
				{ provide: LocationStrategy, useFactory: createNavigatorLocationStrategy, deps: [NAVIGATOR] },
			],
		});
		const currentProps = signal(props);
		const inputNames = Object.keys(props) as (keyof Props & string)[];
		appRef.bootstrap(component, {
			hostElement: element,
			bindings: inputNames.map((name) => inputBinding(name, () => currentProps()[name])),
		});
		return {
			update: (nextProps) => currentProps.set(nextProps),
			unmount: () => appRef.destroy(),
		};
	},
});
