<script setup lang="ts">
import type { DialogContentEmits, DialogContentProps } from 'reka-ui'

import type { HTMLAttributes } from 'vue'
import { XIcon } from '@lucide/vue'
import { reactiveOmit } from '@vueuse/core'
import { cn } from 'cn'
import { usePortalContainer } from 'mfe-flow/vue'
import {
  DialogClose,
  DialogContent,
  DialogPortal,
  useForwardPropsEmits,
} from 'reka-ui'
import { Button } from '@/components/ui/button'
import SheetOverlay from './SheetOverlay.vue'

interface SheetContentProps extends DialogContentProps {
  class?: HTMLAttributes['class']
  side?: 'top' | 'right' | 'bottom' | 'left'
  showCloseButton?: boolean
}

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(defineProps<SheetContentProps>(), {
  side: 'right',
  showCloseButton: true,
})
const emits = defineEmits<DialogContentEmits>()

const delegatedProps = reactiveOmit(props, 'class', 'side', 'showCloseButton')

const forwarded = useForwardPropsEmits(delegatedProps, emits)
const portalContainer = usePortalContainer()
</script>

<template>
  <DialogPortal :to="portalContainer">
    <SheetOverlay />
    <DialogContent
      data-slot="sheet-content"
      :data-side="side"
      :class="cn('orders:bg-popover orders:text-popover-foreground orders:fixed orders:z-50 orders:flex orders:flex-col orders:gap-4 orders:bg-clip-padding orders:text-sm orders:shadow-lg orders:transition orders:duration-200 orders:ease-in-out orders:data-[side=bottom]:inset-x-0 orders:data-[side=bottom]:bottom-0 orders:data-[side=bottom]:h-auto orders:data-[side=bottom]:border-t orders:data-[side=left]:inset-y-0 orders:data-[side=left]:left-0 orders:data-[side=left]:h-full orders:data-[side=left]:w-3/4 orders:data-[side=left]:border-r orders:data-[side=right]:inset-y-0 orders:data-[side=right]:right-0 orders:data-[side=right]:h-full orders:data-[side=right]:w-3/4 orders:data-[side=right]:border-l orders:data-[side=top]:inset-x-0 orders:data-[side=top]:top-0 orders:data-[side=top]:h-auto orders:data-[side=top]:border-b orders:data-[side=left]:sm:max-w-sm orders:data-[side=right]:sm:max-w-sm orders:data-[state=open]:animate-in orders:data-[state=open]:fade-in-0 orders:data-[side=bottom]:data-[state=open]:slide-in-from-bottom-10 orders:data-[side=left]:data-[state=open]:slide-in-from-left-10 orders:data-[side=right]:data-[state=open]:slide-in-from-right-10 orders:data-[side=top]:data-[state=open]:slide-in-from-top-10 orders:data-[state=closed]:animate-out orders:data-[state=closed]:fade-out-0 orders:data-[side=bottom]:data-[state=closed]:slide-out-to-bottom-10 orders:data-[side=left]:data-[state=closed]:slide-out-to-left-10 orders:data-[side=right]:data-[state=closed]:slide-out-to-right-10 orders:data-[side=top]:data-[state=closed]:slide-out-to-top-10', props.class)"
      v-bind="{ ...$attrs, ...forwarded }"
    >
      <slot />

      <DialogClose
        v-if="showCloseButton"
        data-slot="sheet-close"
        as-child
      >
        <Button variant="ghost" class="orders:absolute orders:top-3 orders:right-3" size="icon-sm">
          <XIcon />
          <span class="orders:sr-only">Close</span>
        </Button>
      </DialogClose>
    </DialogContent>
  </DialogPortal>
</template>
