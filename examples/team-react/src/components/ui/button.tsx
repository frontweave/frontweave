import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "team:group/button team:inline-flex team:shrink-0 team:items-center team:justify-center team:rounded-lg team:border team:border-transparent team:bg-clip-padding team:text-sm team:font-medium team:whitespace-nowrap team:transition-all team:outline-none team:select-none team:focus-visible:border-ring team:focus-visible:ring-3 team:focus-visible:ring-ring/50 team:active:not-aria-[haspopup]:translate-y-px team:disabled:pointer-events-none team:disabled:opacity-50 team:aria-invalid:border-destructive team:aria-invalid:ring-3 team:aria-invalid:ring-destructive/20 team:dark:aria-invalid:border-destructive/50 team:dark:aria-invalid:ring-destructive/40 team:[&_svg]:pointer-events-none team:[&_svg]:shrink-0 team:[&_svg:not([class*=size-])]:size-4",
  {
    variants: {
      variant: {
        default: "team:bg-primary team:text-primary-foreground team:hover:bg-primary/80",
        outline:
          "team:border-border team:bg-background team:hover:bg-muted team:hover:text-foreground team:aria-expanded:bg-muted team:aria-expanded:text-foreground team:dark:border-input team:dark:bg-input/30 team:dark:hover:bg-input/50",
        secondary:
          "team:bg-secondary team:text-secondary-foreground team:hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] team:aria-expanded:bg-secondary team:aria-expanded:text-secondary-foreground",
        ghost:
          "team:hover:bg-muted team:hover:text-foreground team:aria-expanded:bg-muted team:aria-expanded:text-foreground team:dark:hover:bg-muted/50",
        destructive:
          "team:bg-destructive/10 team:text-destructive team:hover:bg-destructive/20 team:focus-visible:border-destructive/40 team:focus-visible:ring-destructive/20 team:dark:bg-destructive/20 team:dark:hover:bg-destructive/30 team:dark:focus-visible:ring-destructive/40",
        link: "team:text-primary team:underline-offset-4 team:hover:underline",
      },
      size: {
        default:
          "team:h-8 team:gap-1.5 team:px-2.5 team:has-data-[icon=inline-end]:pr-2 team:has-data-[icon=inline-start]:pl-2",
        xs: "team:h-6 team:gap-1 team:rounded-[min(var(--radius-md),10px)] team:px-2 team:text-xs team:in-data-[slot=button-group]:rounded-lg team:has-data-[icon=inline-end]:pr-1.5 team:has-data-[icon=inline-start]:pl-1.5 team:[&_svg:not([class*=size-])]:size-3",
        sm: "team:h-7 team:gap-1 team:rounded-[min(var(--radius-md),12px)] team:px-2.5 team:text-[0.8rem] team:in-data-[slot=button-group]:rounded-lg team:has-data-[icon=inline-end]:pr-1.5 team:has-data-[icon=inline-start]:pl-1.5 team:[&_svg:not([class*=size-])]:size-3.5",
        lg: "team:h-9 team:gap-1.5 team:px-2.5 team:has-data-[icon=inline-end]:pr-2 team:has-data-[icon=inline-start]:pl-2",
        icon: "team:size-8",
        "icon-xs":
          "team:size-6 team:rounded-[min(var(--radius-md),10px)] team:in-data-[slot=button-group]:rounded-lg team:[&_svg:not([class*=size-])]:size-3",
        "icon-sm":
          "team:size-7 team:rounded-[min(var(--radius-md),12px)] team:in-data-[slot=button-group]:rounded-lg",
        "icon-lg": "team:size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
