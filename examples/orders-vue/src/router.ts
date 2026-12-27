import { createRouter, type RouteRecordRaw } from 'vue-router';
import type { Navigator } from 'mfe-flow/router';
import { createNavigatorHistory } from 'mfe-flow/vue-router';
import NotFoundPage from './NotFoundPage.vue';
import OrderCustomerPage from './OrderCustomerPage.vue';
import OrderProductPage from './OrderProductPage.vue';
import OrderProductsPage from './OrderProductsPage.vue';
import OrdersDetailPage from './OrdersDetailPage.vue';
import OrdersListPage from './OrdersListPage.vue';

const routes: RouteRecordRaw[] = [
	{ path: '/', component: OrdersListPage },
	{
		path: '/:id',
		component: OrdersDetailPage,
		children: [
			{ path: '', component: OrderProductsPage },
			{ path: 'customer', component: OrderCustomerPage },
			{ path: 'products/:productId', component: OrderProductPage },
		],
	},
	{ path: '/:pathMatch(.*)*', component: NotFoundPage },
];

export const createOrdersRouter = (navigator: Navigator) =>
	createRouter({ history: createNavigatorHistory(navigator), routes });
