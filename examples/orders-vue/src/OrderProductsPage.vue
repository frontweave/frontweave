<script setup lang="ts">
import { RouterLink } from 'vue-router';
import { useOrderCart } from './context';
import { usePrice } from './usePrice';

const cart = useOrderCart();
const price = usePrice();
</script>

<template>
	<ul>
		<li v-for="product in cart.products" :key="product.id">
			<RouterLink :to="`/${cart.id}/products/${product.id}`">{{ product.title }}</RouterLink>
			<span>{{ price(product.total) }}</span>
		</li>
	</ul>
</template>
