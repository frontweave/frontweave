<script setup lang="ts">
import { computed, ref } from 'vue';
import { RouterView } from 'vue-router';
import { ConfigProvider } from 'reka-ui';
import { usePlatform, usePortalContainer, useStore } from 'frontweave/vue';
import { Button } from '@/components/ui/button';

const platform = usePlatform();
const portalContainer = usePortalContainer();
const sessionState = useStore(platform.session.state);
const firstName = computed(() =>
	sessionState.value.status === 'authenticated' ? sessionState.value.user.firstName : '',
);
const count = ref(0);
</script>

<template>
	<ConfigProvider :teleport-to="portalContainer">
		<section class="ui-card" data-testid="orders-app">
			<p>Framework : Vue</p>
			<p data-testid="orders-user">{{ firstName }}</p>
			<Button type="button" @click="count += 1">Compteur : {{ count }}</Button>
			<RouterView />
		</section>
	</ConfigProvider>
</template>

<style scoped>
section {
	border: 2px solid #1d4ed8;
	margin-top: 1rem;
	padding: 1rem;
}
</style>
