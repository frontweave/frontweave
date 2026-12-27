<script setup lang="ts">
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';

defineProps<{ open: boolean }>();
const emit = defineEmits<{ stay: []; leave: [] }>();
</script>

<template>
	<AlertDialog :open="open">
		<AlertDialogContent @escape-key-down="emit('stay')">
			<AlertDialogHeader>
				<AlertDialogTitle>Modifications non enregistrées</AlertDialogTitle>
				<AlertDialogDescription>Vous avez des modifications non enregistrées.</AlertDialogDescription>
			</AlertDialogHeader>
			<AlertDialogFooter>
				<AlertDialogCancel @click="emit('stay')">Rester</AlertDialogCancel>
				<AlertDialogAction variant="destructive" @click="emit('leave')">Quitter sans enregistrer</AlertDialogAction>
			</AlertDialogFooter>
		</AlertDialogContent>
	</AlertDialog>
</template>
