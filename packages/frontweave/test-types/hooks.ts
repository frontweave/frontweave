import type { RegisteredPlatform, RemoteModule, RemoteName, RemoteProps } from 'frontweave';
import { injectPlatform } from 'frontweave/angular';
import { usePlatform as useReactPlatform } from 'frontweave/react';
import { usePlatform as useSveltePlatform } from 'frontweave/svelte';
import { defineVueApp, usePlatform as useVuePlatform } from 'frontweave/vue';
import { expectType } from './assert.js';
import type { Equals, Mutual } from './assert.js';
import type { TestPlatform, TestRemotes } from './register.js';

expectType<Equals<RegisteredPlatform, TestPlatform>>();
expectType<Equals<ReturnType<typeof useReactPlatform>, TestPlatform>>();
expectType<Equals<ReturnType<typeof useVuePlatform>, TestPlatform>>();
expectType<Equals<ReturnType<typeof useSveltePlatform>, TestPlatform>>();
expectType<Equals<ReturnType<typeof injectPlatform>, TestPlatform>>();
expectType<Equals<RemoteName, 'orders' | 'team'>>();
expectType<Equals<RemoteModule<'team'>, 'App' | 'Card'>>();
expectType<Mutual<RemoteProps<'team', 'Card'>, TestRemotes['team']['Card']>>();

export const vueApp = (component: Parameters<typeof defineVueApp>[0]) =>
	defineVueApp(component, {
		setup: (_app, context) => {
			expectType<Equals<typeof context.platform, TestPlatform>>();
		},
	});
