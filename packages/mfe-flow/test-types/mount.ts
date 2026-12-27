import { mountRemoteApp } from 'mfe-flow/app';
import type { MountContext, RemoteApp } from 'mfe-flow/app';
import type { Navigator } from 'mfe-flow/router';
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
