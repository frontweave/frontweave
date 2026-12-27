<script setup lang="ts">
import type { SelectContentEmits, SelectContentProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { reactiveOmit } from '@vueuse/core'
import { cn } from 'cn'
import { usePortalContainer } from 'mfe-flow/vue'
import {
  SelectContent,
  SelectPortal,
  SelectViewport,
  useForwardPropsEmits,
} from 'reka-ui'
import { SelectScrollDownButton, SelectScrollUpButton } from '.'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<SelectContentProps & { class?: HTMLAttributes['class'] }>(),
  {
    position: 'item-aligned',
    align: 'center',
  },
)
const emits = defineEmits<SelectContentEmits>()

const delegatedProps = reactiveOmit(props, 'class')

const forwarded = useForwardPropsEmits(delegatedProps, emits)
const portalContainer = usePortalContainer()
</script>

<template>
  <SelectPortal :to="portalContainer">
    <SelectContent
      data-slot="select-content"
      :data-align-trigger="position === 'item-aligned'"
      v-bind="{ ...$attrs, ...forwarded }"
      :class="cn(
        'orders:bg-popover orders:text-popover-foreground orders:data-[state=open]:animate-in orders:data-[state=closed]:animate-out orders:data-[state=closed]:fade-out-0 orders:data-[state=open]:fade-in-0 orders:data-[state=closed]:zoom-out-95 orders:data-[state=open]:zoom-in-95 orders:data-[side=bottom]:slide-in-from-top-2 orders:data-[side=left]:slide-in-from-right-2 orders:data-[side=right]:slide-in-from-left-2 orders:data-[side=top]:slide-in-from-bottom-2 orders:ring-foreground/10 orders:min-w-36 orders:rounded-lg orders:shadow-md orders:ring-1 orders:duration-100 orders:data-[side=inline-start]:slide-in-from-right-2 orders:data-[side=inline-end]:slide-in-from-left-2 orders: orders:cn-menu-translucent orders:relative orders:z-50 orders:max-h-(--reka-select-content-available-height) orders:origin-(--reka-select-content-transform-origin) orders:overflow-x-hidden orders:overflow-y-auto orders:data-[align-trigger=true]:animate-none',
        position === 'popper'
          && 'orders:data-[side=bottom]:translate-y-1 orders:data-[side=left]:-translate-x-1 orders:data-[side=right]:translate-x-1 orders:data-[side=top]:-translate-y-1',
        props.class,
      )
      "
    >
      <SelectScrollUpButton />
      <SelectViewport
        :data-position="position"
        :class="cn(
          'orders:data-[position=popper]:h-(--reka-select-trigger-height) orders:data-[position=popper]:w-full orders:data-[position=popper]:min-w-(--reka-select-trigger-width)',
        )"
      >
        <slot />
      </SelectViewport>
      <SelectScrollDownButton />
    </SelectContent>
  </SelectPortal>
</template>
