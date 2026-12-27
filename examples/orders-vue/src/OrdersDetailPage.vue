<script setup lang="ts">
import { computed, provide, watch } from 'vue';
import { RouterLink, RouterView, useRoute } from 'vue-router';
import { fetchCart, type Breadcrumb } from '@demo/platform';
import { useNavigator, usePlatform } from 'frontweave/vue';
import { Button } from '@/components/ui/button';
import LoadStatus from './LoadStatus.vue';
import { findCartProduct } from './cart';
import { orderCartKey } from './context';
import { toRouteId } from './routeParams';
import { useLoader } from './useLoader';

const route = useRoute();
const platform = usePlatform();
const navigator = useNavigator();
const canOpenInvoice = platform.session.hasAccess('billing.read');
const { state, retry } = useLoader(
	() => toRouteId(route.params.id),
	(id, signal) => fetchCart(platform.session, id, signal),
);
const cart = computed(() => (state.value.status === 'ready' ? state.value.data : undefined));
const productTitle = computed(() => findCartProduct(cart.value, toRouteId(route.params.productId))?.title);
const orderLabel = computed(() => String(route.params.id));
const openInvoice = (id: number): void => {
	navigator.root.push(`/billing/${id}`);
};
const breadcrumbs = computed<Breadcrumb[]>(() => {
	const items: Breadcrumb[] = [
		{ label: 'Commandes', href: navigator.createHref('/') },
		{ label: `Commande ${orderLabel.value}`, href: navigator.createHref(`/${orderLabel.value}`) },
	];
	const title = productTitle.value;
	return title === undefined ? items : [...items, { label: title }];
});

provide(orderCartKey, cart);
watch(breadcrumbs, (items) => platform.setBreadcrumbs(items), { immediate: true });
</script>

<template>
	<LoadStatus v-if="state.status === 'loading' || state.status === 'failed'" :status="state.status" @retry="retry" />
	<h2 v-else-if="state.status === 'notFound'" class="title">Introuvable</h2>
	<template v-else-if="state.status === 'ready'">
		<h2 class="title">Commande {{ state.data.id }}</h2>
		<RouterLink to="/">Toutes les commandes</RouterLink>
		<Button v-if="canOpenInvoice" type="button" @click="openInvoice(state.data.id)">Ouvrir la facture</Button>
		<nav class="ui-tabs" aria-label="Onglets">
			<RouterLink :to="`/${state.data.id}`">Articles</RouterLink>
			<RouterLink :to="`/${state.data.id}/customer`">Client</RouterLink>
		</nav>
		<RouterView />
	</template>
</template>

<style scoped>
.title {
	color: rgb(29, 78, 216);
}
</style>
