<script setup lang="ts">
import { RouterLink } from 'vue-router';

const items = [1, 2, 3];
</script>

<template>
	<h2>Commandes</h2>
	<ul>
		<li v-for="id in items" :key="id">
			<RouterLink :to="`/${id}`">Élément {{ id }}</RouterLink>
		</li>
	</ul>
</template>
