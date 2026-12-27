import { fromStore, type Readable } from 'svelte/store';
import type { Navigator } from '../router/index.js';

export type SvelteAppProps<Props extends object> = Props & { navigator: Navigator };

export const createReactiveProps = <Props extends object>(
	store: Readable<Props>,
	navigator: Navigator,
): SvelteAppProps<Props> => {
	const current = fromStore(store);

	const hasProp = (key: string | symbol): boolean => key === 'navigator' || key in current.current;

	const readProp = (key: string | symbol): unknown =>
		key === 'navigator' ? navigator : current.current[key as keyof Props];

	return new Proxy({} as SvelteAppProps<Props>, {
		get: (_target, key) => readProp(key),
		has: (_target, key) => hasProp(key),
		ownKeys: () => [...Reflect.ownKeys(current.current), 'navigator'],
		getOwnPropertyDescriptor: (_target, key) =>
			hasProp(key) ? { configurable: true, enumerable: true, value: readProp(key) } : undefined,
	});
};
