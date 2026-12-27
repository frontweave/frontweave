<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from 'cn'

const props = defineProps<{ class?: HTMLAttributes['class'] }>()
</script>

<template>
  <div
    data-slot="sheet-header"
    :class="cn('orders:gap-0.5 orders:p-4 orders:flex orders:flex-col', props.class)"
  >
    <slot />
  </div>
</template>
