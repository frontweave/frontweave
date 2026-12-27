import { createRouter, type RouteRecordRaw } from 'vue-router';
import type { Navigator } from 'mfe-flow/router';
import { createNavigatorHistory } from 'mfe-flow/vue-router';
import NotFoundPage from './NotFoundPage.vue';
import OrdersDetailPage from './OrdersDetailPage.vue';
import OrdersListPage from './OrdersListPage.vue';

const routes: RouteRecordRaw[] = [
	{ path: '/', component: OrdersListPage },
	{ path: '/:id', component: OrdersDetailPage },
	{ path: '/:pathMatch(.*)*', component: NotFoundPage },
];

export const createOrdersRouter = (navigator: Navigator) =>
	createRouter({ history: createNavigatorHistory(navigator), routes });
