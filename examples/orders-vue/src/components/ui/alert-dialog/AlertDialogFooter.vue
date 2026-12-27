<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from 'cn'

const props = defineProps<{
  class?: HTMLAttributes['class']
}>()
</script>

<template>
  <div
    data-slot="alert-dialog-footer"
    :class="
      cn(
        'orders:bg-muted/50 orders:-mx-4 orders:-mb-4 orders:rounded-b-xl orders:border-t orders:p-4 orders:flex orders:flex-col-reverse orders:gap-2 orders:group-data-[size=sm]/alert-dialog-content:grid orders:group-data-[size=sm]/alert-dialog-content:grid-cols-2 orders:sm:flex-row orders:sm:justify-end',
        props.class,
      )
    "
  >
    <slot />
  </div>
</template>
