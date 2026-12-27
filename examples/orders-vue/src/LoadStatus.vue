<script setup lang="ts">
defineProps<{ status: 'loading' | 'failed' }>();
const emit = defineEmits<{ retry: [] }>();
</script>

<template>
	<p v-if="status === 'loading'" role="status">Chargement</p>
	<template v-else>
		<p role="alert">Erreur de chargement</p>
		<button type="button" class="ui-button" @click="emit('retry')">Réessayer</button>
	</template>
</template>
