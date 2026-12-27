<script setup lang="ts">
const emit = defineEmits<{ stay: []; leave: [] }>();
</script>

<template>
	<div role="alertdialog" aria-label="Modifications non enregistrées" class="ui-card">
		<p>Vous avez des modifications non enregistrées.</p>
		<button type="button" class="ui-button" @click="emit('stay')">Rester</button>
		<button type="button" class="ui-button" @click="emit('leave')">Quitter sans enregistrer</button>
	</div>
</template>
