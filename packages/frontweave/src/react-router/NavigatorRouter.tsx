import { useMemo, type ReactNode } from 'react';
import { NavigationType, Router, parsePath, type Location } from 'react-router';
import type { NavigationAction, Navigator } from '../router/types.js';
import { createRouterNavigator } from './createRouterNavigator.js';
import { useNavigation, type Navigation } from './useNavigation.js';

export type NavigatorRouterProps = { navigator: Navigator; children?: ReactNode };

const navigationTypes: Record<NavigationAction, NavigationType> = {
	push: NavigationType.Push,
	replace: NavigationType.Replace,
	pop: NavigationType.Pop,
};

const toLocation = (navigation: Navigation): Partial<Location> => ({
	...parsePath(navigation.path),
	state: navigation.state,
	key: navigation.key,
});

export const NavigatorRouter = ({ navigator, children }: NavigatorRouterProps) => {
	const navigation = useNavigation(navigator);
	const routerNavigator = useMemo(() => createRouterNavigator(navigator), [navigator]);

	return (
		<Router
			location={toLocation(navigation)}
			navigationType={navigationTypes[navigation.action]}
			navigator={routerNavigator}
		>
			{children}
		</Router>
	);
};
