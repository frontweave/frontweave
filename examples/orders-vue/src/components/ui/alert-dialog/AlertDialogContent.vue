<script setup lang="ts">
import type { AlertDialogContentEmits, AlertDialogContentProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { reactiveOmit } from '@vueuse/core'
import { cn } from 'cn'
import { usePortalContainer } from 'mfe-flow/vue'
import {
  AlertDialogContent,
  AlertDialogOverlay,
  AlertDialogPortal,
  useForwardPropsEmits,
} from 'reka-ui'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<AlertDialogContentProps & {
    class?: HTMLAttributes['class']
    size?: 'default' | 'sm'
  }>(),
  {
    size: 'default',
  },
)
const emits = defineEmits<AlertDialogContentEmits>()

const delegatedProps = reactiveOmit(props, 'class', 'size')

const forwarded = useForwardPropsEmits(delegatedProps, emits)
const portalContainer = usePortalContainer()
</script>

<template>
  <AlertDialogPortal :to="portalContainer">
    <AlertDialogOverlay
      data-slot="alert-dialog-overlay"
      class="orders:data-[state=open]:animate-in orders:data-[state=closed]:animate-out orders:data-[state=closed]:fade-out-0 orders:data-[state=open]:fade-in-0 orders:bg-black/10 orders:duration-100 orders:supports-backdrop-filter:backdrop-blur-xs orders:fixed orders:inset-0 orders:z-50"
    />
    <AlertDialogContent
      data-slot="alert-dialog-content"
      :data-size="size"
      v-bind="{ ...$attrs, ...forwarded }"
      :class="
        cn(
          'orders:data-[state=open]:animate-in orders:data-[state=closed]:animate-out orders:data-[state=closed]:fade-out-0 orders:data-[state=open]:fade-in-0 orders:data-[state=closed]:zoom-out-95 orders:data-[state=open]:zoom-in-95 orders:bg-popover orders:text-popover-foreground orders:ring-foreground/10 orders:gap-4 orders:rounded-xl orders:p-4 orders:ring-1 orders:duration-100 orders:data-[size=default]:max-w-xs orders:data-[size=sm]:max-w-xs orders:data-[size=default]:sm:max-w-sm orders:group/alert-dialog-content orders:fixed orders:top-1/2 orders:left-1/2 orders:z-50 orders:grid orders:w-full orders:-translate-x-1/2 orders:-translate-y-1/2 orders:outline-none',
          props.class,
        )
      "
    >
      <slot />
    </AlertDialogContent>
  </AlertDialogPortal>
</template>
