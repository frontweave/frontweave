import type { RegisteredPlatform, RemoteName } from 'frontweave';
import { mountRemoteApp } from 'frontweave/app';
import type { RemoteApp } from 'frontweave/app';
import { RemoteAppView, usePlatform } from 'frontweave/react';
import type { Navigator } from 'frontweave/router';
import type { Remotes } from 'frontweave/runtime';

type Equals<Left, Right> = (<Value>() => Value extends Left ? 1 : 2) extends <Value>() => Value extends Right ? 1 : 2
	? true
	: false;

const expectType = <Result extends true>(result?: Result): void => void result;

declare const navigator: Navigator;
declare const remotes: Remotes;
declare const container: HTMLElement;
declare const app: RemoteApp<object>;
declare const anyName: string;

expectType<Equals<RegisteredPlatform, unknown>>();
expectType<Equals<ReturnType<typeof usePlatform>, unknown>>();
expectType<Equals<RemoteName, string>>();

const shared = { remotes, navigator, basePath: '/' };

export const platformOmitted = <RemoteAppView {...shared} remote='anything' module='App' />;

export const platformGiven = <RemoteAppView {...shared} remote='anything' module='Whatever' platform={{ any: 'value' }} />;

export const dynamicName = <RemoteAppView {...shared} remote={anyName} module={anyName} props={{ id: 1 }} />;

export const mounted = mountRemoteApp<object>({
	container,
	load: async () => app,
	navigator,
	props: {},
	onReady: () => undefined,
	onError: () => undefined,
});
