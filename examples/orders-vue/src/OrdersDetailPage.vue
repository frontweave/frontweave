<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink, useRoute } from 'vue-router';

const route = useRoute();
const id = computed(() => String(route.params.id));
const tab = computed(() => (typeof route.query.tab === 'string' ? route.query.tab : 'aucun'));
</script>

<template>
	<h2>Commandes {{ id }}</h2>
	<p data-testid="orders-tab">{{ tab }}</p>
	<RouterLink :to="{ path: `/${id}`, query: { tab: 'historique' } }">Historique</RouterLink>
	<RouterLink to="/">Retour à la liste</RouterLink>
	<a :href="`/stock/${id}`">Voir dans le remote suivant</a>
</template>
