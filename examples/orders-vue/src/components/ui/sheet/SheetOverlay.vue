<script setup lang="ts">
import type { DialogOverlayProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { reactiveOmit } from '@vueuse/core'
import { cn } from 'cn'
import { DialogOverlay } from 'reka-ui'

const props = defineProps<DialogOverlayProps & { class?: HTMLAttributes['class'] }>()

const delegatedProps = reactiveOmit(props, 'class')
</script>

<template>
  <DialogOverlay
    data-slot="sheet-overlay"
    :class="cn('orders:bg-black/10 orders:supports-backdrop-filter:backdrop-blur-xs orders:fixed orders:inset-0 orders:z-50 orders:duration-100 orders:data-[state=open]:animate-in orders:data-[state=open]:fade-in-0 orders:data-[state=closed]:animate-out orders:data-[state=closed]:fade-out-0', props.class)"
    v-bind="delegatedProps"
  >
    <slot />
  </DialogOverlay>
</template>
