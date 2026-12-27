<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from 'cn'

const props = defineProps<{
  class?: HTMLAttributes['class']
}>()
</script>

<template>
  <div
    data-slot="alert-dialog-header"
    :class="cn('orders:grid orders:grid-rows-[auto_1fr] orders:place-items-center orders:gap-1.5 orders:text-center orders:has-data-[slot=alert-dialog-media]:grid-rows-[auto_auto_1fr] orders:has-data-[slot=alert-dialog-media]:gap-x-4 orders:sm:group-data-[size=default]/alert-dialog-content:place-items-start orders:sm:group-data-[size=default]/alert-dialog-content:text-left orders:sm:group-data-[size=default]/alert-dialog-content:has-data-[slot=alert-dialog-media]:grid-rows-[auto_1fr]', props.class)"
  >
    <slot />
  </div>
</template>
