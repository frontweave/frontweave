<script setup lang="ts">
import { ref } from 'vue';
import { useLeaveGuard } from 'mfe-flow/vue';
import LeaveDialog from './LeaveDialog.vue';

const draft = ref('');
const savedText = ref('');
const isSaved = ref(false);
const { isBlocked, proceed, cancel } = useLeaveGuard(() => draft.value !== savedText.value);

const save = (): void => {
	savedText.value = draft.value;
	isSaved.value = true;
};
</script>

<template>
	<label>
		Note
		<textarea v-model="draft" class="ui-input" @input="isSaved = false" />
	</label>
	<button type="button" class="ui-button" @click="save">Enregistrer la note</button>
	<p v-if="isSaved" role="status">Note enregistrée</p>
	<LeaveDialog v-if="isBlocked" @stay="cancel" @leave="proceed" />
</template>
