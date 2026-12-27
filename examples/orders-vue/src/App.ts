import './tailwind.css';
import { defineVueApp } from 'mfe-flow/vue';
import type { RemoteProps } from 'mfe-flow';
import OrdersApp from './OrdersApp.vue';
import { createOrdersRouter } from './router';

export default defineVueApp<RemoteProps<'orders', 'App'>>(OrdersApp, {
	setup(app, { navigator }) {
		app.use(createOrdersRouter(navigator));
	},
});
