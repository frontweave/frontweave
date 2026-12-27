<script setup lang="ts">
import type { SelectItemProps } from 'reka-ui'

import type { HTMLAttributes } from 'vue'
import { CheckIcon } from '@lucide/vue'
import { reactiveOmit } from '@vueuse/core'
import { cn } from 'cn'
import {
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  useForwardProps,
} from 'reka-ui'

const props = defineProps<SelectItemProps & { class?: HTMLAttributes['class'] }>()

const delegatedProps = reactiveOmit(props, 'class')

const forwardedProps = useForwardProps(delegatedProps)
</script>

<template>
  <SelectItem
    data-slot="select-item"
    v-bind="forwardedProps"
    :class="
      cn(
        'orders:focus:bg-accent orders:focus:text-accent-foreground orders:not-data-[variant=destructive]:focus:**:text-accent-foreground orders:gap-1.5 orders:rounded-md orders:py-1 orders:pr-8 orders:pl-1.5 orders:text-sm orders:[&_svg:not([class*=size-])]:size-4 orders:*:[span]:last:flex orders:*:[span]:last:items-center orders:*:[span]:last:gap-2 orders:relative orders:flex orders:w-full orders:cursor-default orders:items-center orders:outline-hidden orders:select-none orders:data-[disabled]:pointer-events-none orders:data-[disabled]:opacity-50 orders:[&_svg]:pointer-events-none orders:[&_svg]:shrink-0',
        props.class,
      )
    "
  >
    <span class="orders:pointer-events-none orders:absolute orders:right-2 orders:flex orders:size-4 orders:items-center orders:justify-center">
      <SelectItemIndicator>
        <slot name="indicator-icon">
          <CheckIcon class="orders:pointer-events-none" />
        </slot>
      </SelectItemIndicator>
    </span>

    <SelectItemText>
      <slot />
    </SelectItemText>
  </SelectItem>
</template>
