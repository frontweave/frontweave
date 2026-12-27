<script setup lang="ts">
import { Button } from '@/components/ui/button';

defineProps<{ status: 'loading' | 'failed' }>();
const emit = defineEmits<{ retry: [] }>();
</script>

<template>
	<p v-if="status === 'loading'" role="status">Chargement</p>
	<template v-else>
		<p role="alert">Erreur de chargement</p>
		<Button type="button" @click="emit('retry')">Réessayer</Button>
	</template>
</template>
