import { defineVueApp } from 'mfe-flow/vue';
import OrdersApp from './OrdersApp.vue';
import { createOrdersRouter } from './router';

export default defineVueApp<{ userName: string }>(OrdersApp, {
	setup(app, { navigator }) {
		app.use(createOrdersRouter(navigator));
	},
});
