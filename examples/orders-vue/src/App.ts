import { defineVueApp } from 'mfe-flow/vue';
import type { PlatformProps } from '@demo/platform';
import OrdersApp from './OrdersApp.vue';
import { navigatorKey } from './context';
import { createOrdersRouter } from './router';

export default defineVueApp<PlatformProps>(OrdersApp, {
	setup(app, { navigator }) {
		app.provide(navigatorKey, navigator);
		app.use(createOrdersRouter(navigator));
	},
});
