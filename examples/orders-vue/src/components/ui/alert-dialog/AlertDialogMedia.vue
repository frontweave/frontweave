<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from 'cn'

const props = defineProps<{
  class?: HTMLAttributes['class']
}>()
</script>

<template>
  <div
    data-slot="alert-dialog-media"
    :class="cn('orders:bg-muted orders:mb-2 orders:inline-flex orders:size-10 orders:items-center orders:justify-center orders:rounded-md orders:sm:group-data-[size=default]/alert-dialog-content:row-span-2 orders:*:[svg:not([class*=size-])]:size-6', props.class)"
  >
    <slot />
  </div>
</template>
