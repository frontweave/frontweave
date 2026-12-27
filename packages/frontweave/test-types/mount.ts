import { mountRemoteApp } from 'frontweave/app';
import type { MountContext, RemoteApp } from 'frontweave/app';
import type { Navigator } from 'frontweave/router';
import { expectType } from './assert.js';
import type { Equals } from './assert.js';
import type { TestPlatform } from './register.js';

declare const navigator: Navigator;
declare const container: HTMLElement;
declare const platform: TestPlatform;
declare const app: RemoteApp<object>;
declare const context: MountContext<object>;

expectType<Equals<typeof context.platform, TestPlatform>>();

const base = {
	container,
	load: async () => app,
	navigator,
	props: {},
	onReady: () => undefined,
	onError: () => undefined,
};

export const complete = mountRemoteApp<object>({ ...base, platform });

// @ts-expect-error
export const missingPlatform = mountRemoteApp<object>(base);

// @ts-expect-error
export const wrongPlatform = mountRemoteApp<object>({ ...base, platform: { currency: 1 } });
