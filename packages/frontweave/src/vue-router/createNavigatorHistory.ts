import type { HistoryState, RouterHistory } from 'vue-router';
import { createExternalNavigator, type Navigator } from '../router/index.js';

type NavigationCallback = Parameters<RouterHistory['listen']>[0];
type NavigationInformation = Parameters<NavigationCallback>[2];
type NavigationType = NavigationInformation['type'];
type NavigationDirection = NavigationInformation['direction'];

const POP = 'pop' as NavigationType;

const directionOf = (delta: number): NavigationDirection =>
	(delta > 0 ? 'forward' : delta < 0 ? 'back' : '') as NavigationDirection;

const toHistoryState = (state: unknown): HistoryState =>
	typeof state === 'object' && state !== null ? (state as HistoryState) : {};

export const createNavigatorHistory = (navigator: Navigator): RouterHistory => {
	const external = createExternalNavigator(navigator);
	const listeners = new Set<NavigationCallback>();
	let previousPath = external.path;

	const unsubscribe = external.subscribe((update) => {
		const from = previousPath;
		previousPath = update.path;
		for (const listener of listeners) {
			listener(update.path, from, { type: POP, delta: update.delta, direction: directionOf(update.delta) });
		}
	});

	return {
		base: '',
		get location() {
			return external.path;
		},
		get state() {
			return toHistoryState(external.state);
		},
		push(to, data) {
			external.push(to, data);
			previousPath = external.path;
		},
		replace(to, data) {
			external.replace(to, data);
			previousPath = external.path;
		},
		go(delta, triggerListeners = true) {
			external.go(delta, { silent: !triggerListeners });
		},
		listen(callback) {
			listeners.add(callback);
			return () => {
				listeners.delete(callback);
			};
		},
		createHref: (to) => external.createHref(to),
		destroy() {
			unsubscribe();
			listeners.clear();
		},
	};
};
