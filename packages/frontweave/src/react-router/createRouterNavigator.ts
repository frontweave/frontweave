import { createPath, type Navigator as RouterNavigator, type To } from 'react-router';
import type { Navigator } from '../router/types.js';

const toPath = (to: To): string => (typeof to === 'string' ? to : createPath(to));

export const createRouterNavigator = (navigator: Navigator): RouterNavigator => ({
	createHref: (to) => navigator.createHref(toPath(to)),
	go: (delta) => navigator.go(delta),
	push: (to, state) => navigator.push(toPath(to), state),
	replace: (to, state) => navigator.replace(toPath(to), state),
});
