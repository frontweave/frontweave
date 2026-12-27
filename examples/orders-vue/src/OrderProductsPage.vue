<script setup lang="ts">
import { computed, ref } from 'vue';
import { RouterLink } from 'vue-router';
import ProductsFilterSheet from './ProductsFilterSheet.vue';
import { useOrderCart } from './context';
import { sortProducts, type ProductSortKey } from './productSort';
import { usePrice } from './usePrice';

const cart = useOrderCart();
const price = usePrice();
const sortKey = ref<ProductSortKey>();
const products = computed(() => sortProducts(cart.products, sortKey.value));
</script>

<template>
	<ProductsFilterSheet v-model="sortKey" />
	<ul>
		<li v-for="product in products" :key="product.id">
			<RouterLink :to="`/${cart.id}/products/${product.id}`">{{ product.title }}</RouterLink>
			<span>{{ price(product.total) }}</span>
		</li>
	</ul>
</template>
