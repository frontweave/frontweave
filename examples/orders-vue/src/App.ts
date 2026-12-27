import './tailwind.css';
import { defineVueApp } from 'frontweave/vue';
import type { RemoteProps } from 'frontweave';
import OrdersApp from './OrdersApp.vue';
import { createOrdersRouter } from './router';

export default defineVueApp<RemoteProps<'orders', 'App'>>(OrdersApp, {
	setup(app, { navigator }) {
		app.use(createOrdersRouter(navigator));
	},
});
