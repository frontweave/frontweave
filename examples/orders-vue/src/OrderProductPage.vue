<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { findCartProduct } from './cart';
import { useOrderCart } from './context';
import { toRouteId } from './routeParams';
import { usePrice } from './usePrice';

const route = useRoute();
const cart = useOrderCart();
const price = usePrice();
const product = computed(() => findCartProduct(cart, toRouteId(route.params.productId)));
</script>

<template>
	<template v-if="product !== undefined">
		<h2 class="title">{{ product.title }}</h2>
		<p>Prix unitaire : {{ price(product.price) }}</p>
		<p>Quantité : <span data-testid="order-quantity">{{ product.quantity }}</span></p>
		<p>Total : {{ price(product.total) }}</p>
		<p class="ui-actions">
			<RouterLink :to="`/${cart.id}`">Retour à la commande</RouterLink>
			<a :href="`/stock/${product.id}`">Voir en stock</a>
		</p>
	</template>
	<h2 v-else class="title">Introuvable</h2>
</template>

<style scoped>
.title {
	color: rgb(29, 78, 216);
}
</style>
