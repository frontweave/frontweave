<script setup lang="ts">
import { fetchMember } from '@demo/platform';
import { usePlatform } from 'frontweave/vue';
import LoadStatus from './LoadStatus.vue';
import OrderNote from './OrderNote.vue';
import { useOrderCart } from './context';
import { useLoader } from './useLoader';

const platform = usePlatform();
const cart = useOrderCart();
const { state, retry } = useLoader(
	() => cart.userId,
	(userId, signal) => fetchMember(platform.session, userId, signal),
);
</script>

<template>
	<LoadStatus v-if="state.status === 'loading' || state.status === 'failed'" :status="state.status" @retry="retry" />
	<h2 v-else-if="state.status === 'notFound'" class="title">Introuvable</h2>
	<template v-else-if="state.status === 'ready'">
		<p>{{ state.data.firstName }} {{ state.data.lastName }}</p>
		<p>{{ state.data.email }}</p>
		<a :href="`/team/${cart.userId}`">Voir la fiche équipe</a>
		<OrderNote />
	</template>
</template>

<style scoped>
.title {
	color: rgb(29, 78, 216);
}
</style>
