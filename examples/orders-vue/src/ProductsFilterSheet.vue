<script setup lang="ts">
import { useId } from 'vue';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
	Sheet,
	SheetClose,
	SheetContent,
	SheetFooter,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from '@/components/ui/sheet';
import { productSortOptions, toProductSortKey, type ProductSortKey } from './productSort';

const selectId = useId();
const sortKey = defineModel<ProductSortKey>();

const selectSortKey = (value: unknown): void => {
	sortKey.value = toProductSortKey(value);
};
</script>

<template>
	<Sheet>
		<SheetTrigger as-child>
			<Button type="button" variant="outline">Filtrer</Button>
		</SheetTrigger>
		<SheetContent :show-close-button="false">
			<SheetHeader>
				<SheetTitle>Filtrer les articles</SheetTitle>
			</SheetHeader>
			<div class="orders:grid orders:gap-2 orders:px-4">
				<label :for="selectId">Trier par</label>
				<Select :model-value="sortKey" @update:model-value="selectSortKey">
					<SelectTrigger :id="selectId" class="orders:w-full">
						<SelectValue placeholder="Ordre de la commande" />
					</SelectTrigger>
					<SelectContent>
						<SelectItem v-for="option in productSortOptions" :key="option.value" :value="option.value">
							{{ option.label }}
						</SelectItem>
					</SelectContent>
				</Select>
			</div>
			<SheetFooter>
				<SheetClose as-child>
					<Button type="button" variant="outline">Fermer</Button>
				</SheetClose>
			</SheetFooter>
		</SheetContent>
	</Sheet>
</template>
