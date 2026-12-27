import type { VariantProps } from 'class-variance-authority'
import { cva } from 'class-variance-authority'

export { default as Button } from './Button.vue'

export const buttonVariants = cva(
  'orders:focus-visible:border-ring orders:focus-visible:ring-ring/50 orders:aria-invalid:ring-destructive/20 orders:dark:aria-invalid:ring-destructive/40 orders:aria-invalid:border-destructive orders:dark:aria-invalid:border-destructive/50 orders:rounded-lg orders:border orders:border-transparent orders:bg-clip-padding orders:text-sm orders:font-medium orders:focus-visible:ring-3 orders:aria-invalid:ring-3 orders:active:not-aria-[haspopup]:translate-y-px orders:[&_svg:not([class*=size-])]:size-4 orders:group/button orders:inline-flex orders:shrink-0 orders:items-center orders:justify-center orders:whitespace-nowrap orders:transition-all orders:outline-none orders:select-none orders:disabled:pointer-events-none orders:disabled:opacity-50 orders:[&_svg]:pointer-events-none orders:[&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'orders:bg-primary orders:text-primary-foreground orders:[a]:hover:bg-primary/80',
        outline: 'orders:border-border orders:bg-background orders:hover:bg-muted orders:hover:text-foreground orders:dark:bg-input/30 orders:dark:border-input orders:dark:hover:bg-input/50 orders:aria-expanded:bg-muted orders:aria-expanded:text-foreground',
        secondary: 'orders:bg-secondary orders:text-secondary-foreground orders:hover:bg-secondary/80 orders:aria-expanded:bg-secondary orders:aria-expanded:text-secondary-foreground',
        ghost: 'orders:hover:bg-muted orders:hover:text-foreground orders:dark:hover:bg-muted/50 orders:aria-expanded:bg-muted orders:aria-expanded:text-foreground',
        destructive: 'orders:bg-destructive/10 orders:hover:bg-destructive/20 orders:focus-visible:ring-destructive/20 orders:dark:focus-visible:ring-destructive/40 orders:dark:bg-destructive/20 orders:text-destructive orders:focus-visible:border-destructive/40 orders:dark:hover:bg-destructive/30',
        link: 'orders:text-primary orders:underline-offset-4 orders:hover:underline',
      },
      size: {
        'default': 'orders:h-8 orders:gap-1.5 orders:px-2.5 orders:has-data-[icon=inline-end]:pr-2 orders:has-data-[icon=inline-start]:pl-2',
        'xs': 'orders:h-6 orders:gap-1 orders:rounded-[min(var(--radius-md),10px)] orders:px-2 orders:text-xs orders:in-data-[slot=button-group]:rounded-lg orders:has-data-[icon=inline-end]:pr-1.5 orders:has-data-[icon=inline-start]:pl-1.5 orders:[&_svg:not([class*=size-])]:size-3',
        'sm': 'orders:h-7 orders:gap-1 orders:rounded-[min(var(--radius-md),12px)] orders:px-2.5 orders:text-[0.8rem] orders:in-data-[slot=button-group]:rounded-lg orders:has-data-[icon=inline-end]:pr-1.5 orders:has-data-[icon=inline-start]:pl-1.5 orders:[&_svg:not([class*=size-])]:size-3.5',
        'lg': 'orders:h-9 orders:gap-1.5 orders:px-2.5 orders:has-data-[icon=inline-end]:pr-2 orders:has-data-[icon=inline-start]:pl-2',
        'icon': 'orders:size-8',
        'icon-xs': 'orders:size-6 orders:rounded-[min(var(--radius-md),10px)] orders:in-data-[slot=button-group]:rounded-lg orders:[&_svg:not([class*=size-])]:size-3',
        'icon-sm': 'orders:size-7 orders:rounded-[min(var(--radius-md),12px)] orders:in-data-[slot=button-group]:rounded-lg',
        'icon-lg': 'orders:size-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)
export type ButtonVariants = VariantProps<typeof buttonVariants>
