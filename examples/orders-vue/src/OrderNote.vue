<script setup lang="ts">
import { ref } from 'vue';
import { useLeaveGuard, usePlatform } from 'frontweave/vue';
import { Button } from '@/components/ui/button';
import LeaveDialog from './LeaveDialog.vue';

const platform = usePlatform();
const draft = ref('');
const savedText = ref('');
const isSaved = ref(false);
const { isBlocked, proceed, cancel } = useLeaveGuard(() => draft.value !== savedText.value);

const save = (): void => {
	savedText.value = draft.value;
	isSaved.value = true;
	platform.notify('Note enregistrée');
};
</script>

<template>
	<label>
		Note
		<textarea v-model="draft" class="ui-input" @input="isSaved = false" />
	</label>
	<Button type="button" @click="save">Enregistrer la note</Button>
	<p v-if="isSaved" role="status">Note enregistrée</p>
	<LeaveDialog :open="isBlocked" @stay="cancel" @leave="proceed" />
</template>
