<script setup lang="ts">
import { computed, ref } from 'vue';
import { RouterView } from 'vue-router';
import { usePlatform, useStore } from 'mfe-flow/vue';

const platform = usePlatform();
const sessionState = useStore(platform.session.state);
const firstName = computed(() =>
	sessionState.value.status === 'authenticated' ? sessionState.value.user.firstName : '',
);
const count = ref(0);
</script>

<template>
	<section class="ui-card" data-testid="orders-app">
		<p>Framework : Vue</p>
		<p data-testid="orders-user">{{ firstName }}</p>
		<button type="button" class="ui-button" @click="count += 1">Compteur : {{ count }}</button>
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
