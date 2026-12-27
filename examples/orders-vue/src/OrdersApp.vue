<script setup lang="ts">
import { ref } from 'vue';
import { RouterView } from 'vue-router';

defineProps<{ userName: string }>();

const count = ref(0);
</script>

<template>
	<section data-testid="orders-app">
		<p>Framework : Vue</p>
		<p data-testid="orders-user">{{ userName }}</p>
		<button type="button" @click="count += 1">Compteur : {{ count }}</button>
		<RouterView />
	</section>
</template>

<style scoped>
section {
	border: 2px solid #1d4ed8;
	margin-top: 1rem;
	padding: 1rem;
}
</style>
