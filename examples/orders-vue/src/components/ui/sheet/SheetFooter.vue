<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from 'cn'

const props = defineProps<{ class?: HTMLAttributes['class'] }>()
</script>

<template>
  <div
    data-slot="sheet-footer"
    :class="cn('orders:gap-2 orders:p-4 orders:mt-auto orders:flex orders:flex-col', props.class)"
  >
    <slot />
  </div>
</template>
