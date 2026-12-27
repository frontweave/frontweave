import { useEffect, useState } from 'react';
import type { NavigationAction, Navigator } from '../router/types.js';

export type Navigation = { path: string; state: unknown; action: NavigationAction; key: string };

let navigationCount = 0;

const createNavigation = (path: string, state: unknown, action: NavigationAction): Navigation => {
	navigationCount += 1;
	return { path, state, action, key: String(navigationCount) };
};

export const useNavigation = (navigator: Navigator): Navigation => {
	const [navigation, setNavigation] = useState(() => createNavigation(navigator.path, navigator.state, 'pop'));

	useEffect(() => {
		const unsubscribe = navigator.subscribe((update) => {
			setNavigation(createNavigation(update.path, update.state, update.action));
		});
		setNavigation((current) =>
			current.path === navigator.path && current.state === navigator.state
				? current
				: createNavigation(navigator.path, navigator.state, 'pop'),
		);
		return unsubscribe;
	}, [navigator]);

	return navigation;
};
