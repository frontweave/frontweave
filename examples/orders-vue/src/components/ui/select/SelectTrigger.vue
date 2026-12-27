<script setup lang="ts">
import type { SelectTriggerProps } from 'reka-ui'

import type { HTMLAttributes } from 'vue'
import { ChevronDownIcon } from '@lucide/vue'
import { reactiveOmit } from '@vueuse/core'
import { cn } from 'cn'
import { SelectIcon, SelectTrigger, useForwardProps } from 'reka-ui'

const props = withDefaults(
  defineProps<SelectTriggerProps & { class?: HTMLAttributes['class'], size?: 'sm' | 'default' }>(),
  { size: 'default' },
)

const delegatedProps = reactiveOmit(props, 'class', 'size')
const forwardedProps = useForwardProps(delegatedProps)
</script>

<template>
  <SelectTrigger
    data-slot="select-trigger"
    :data-size="size"
    v-bind="forwardedProps"
    :class="cn(
      'orders:border-input orders:data-placeholder:text-muted-foreground orders:dark:bg-input/30 orders:dark:hover:bg-input/50 orders:focus-visible:border-ring orders:focus-visible:ring-ring/50 orders:aria-invalid:ring-destructive/20 orders:dark:aria-invalid:ring-destructive/40 orders:aria-invalid:border-destructive orders:dark:aria-invalid:border-destructive/50 orders:gap-1.5 orders:rounded-lg orders:border orders:bg-transparent orders:py-2 orders:pr-2 orders:pl-2.5 orders:text-sm orders:transition-colors orders:select-none orders:focus-visible:ring-3 orders:aria-invalid:ring-3 orders:data-[size=default]:h-8 orders:data-[size=sm]:h-7 orders:data-[size=sm]:rounded-[min(var(--radius-md),10px)] orders:*:data-[slot=select-value]:gap-1.5 orders:[&_svg:not([class*=size-])]:size-4 orders:flex orders:w-fit orders:items-center orders:justify-between orders:whitespace-nowrap orders:outline-none orders:disabled:cursor-not-allowed orders:disabled:opacity-50 orders:*:data-[slot=select-value]:line-clamp-1 orders:*:data-[slot=select-value]:flex orders:*:data-[slot=select-value]:items-center orders:[&_svg]:pointer-events-none orders:[&_svg]:shrink-0',
      props.class,
    )"
  >
    <slot />
    <SelectIcon as-child>
      <ChevronDownIcon class="orders:text-muted-foreground orders:size-4 orders:pointer-events-none" />
    </SelectIcon>
  </SelectTrigger>
</template>
