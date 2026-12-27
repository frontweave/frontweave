<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { fetchCarts } from '@demo/platform';
import { usePlatform } from 'frontweave/vue';
import LoadStatus from './LoadStatus.vue';
import { toPageNumber } from './routeParams';
import { useLoader } from './useLoader';
import { usePrice } from './usePrice';

const PAGE_SIZE = 10;

const route = useRoute();
const platform = usePlatform();
const price = usePrice();
const page = computed(() => toPageNumber(route.query.page));
const { state, retry } = useLoader(
	() => page.value,
	(pageNumber, signal) =>
		fetchCarts(platform.session, { limit: PAGE_SIZE, skip: (pageNumber - 1) * PAGE_SIZE }, signal),
);
const hasNextPage = computed(
	() => state.value.status === 'ready' && page.value * PAGE_SIZE < state.value.data.total,
);

platform.setBreadcrumbs([{ label: 'Commandes' }]);
</script>

<template>
	<h2 class="title">Commandes</h2>
	<LoadStatus v-if="state.status === 'loading' || state.status === 'failed'" :status="state.status" @retry="retry" />
	<h2 v-else-if="state.status === 'notFound'" class="title">Introuvable</h2>
	<template v-else-if="state.status === 'ready'">
		<table class="ui-table">
			<thead>
				<tr>
					<th scope="col">Commande</th>
					<th scope="col">Total</th>
				</tr>
			</thead>
			<tbody>
				<tr v-for="cart in state.data.carts" :key="cart.id">
					<td>
						<RouterLink :to="`/${cart.id}`">Commande {{ cart.id }}</RouterLink>
					</td>
					<td>{{ price(cart.total) }}</td>
				</tr>
			</tbody>
		</table>
		<nav class="ui-actions" aria-label="Pagination">
			<RouterLink v-if="page > 1" :to="{ path: '/', query: { page: page - 1 } }">Page précédente</RouterLink>
			<RouterLink v-if="hasNextPage" :to="{ path: '/', query: { page: page + 1 } }">Page suivante</RouterLink>
		</nav>
	</template>
</template>

<style scoped>
.title {
	color: rgb(29, 78, 216);
}
</style>
