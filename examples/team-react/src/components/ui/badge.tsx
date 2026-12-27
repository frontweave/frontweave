import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const badgeVariants = cva(
  "team:group/badge team:inline-flex team:h-5 team:w-fit team:shrink-0 team:items-center team:justify-center team:gap-1 team:overflow-hidden team:rounded-4xl team:border team:border-transparent team:px-2 team:py-0.5 team:text-xs team:font-medium team:whitespace-nowrap team:transition-all team:focus-visible:border-ring team:focus-visible:ring-[3px] team:focus-visible:ring-ring/50 team:has-data-[icon=inline-end]:pr-1.5 team:has-data-[icon=inline-start]:pl-1.5 team:aria-invalid:border-destructive team:aria-invalid:ring-destructive/20 team:dark:aria-invalid:ring-destructive/40 team:[&>svg]:pointer-events-none team:[&>svg]:size-3!",
  {
    variants: {
      variant: {
        default: "team:bg-primary team:text-primary-foreground team:[a]:hover:bg-primary/80",
        secondary:
          "team:bg-secondary team:text-secondary-foreground team:[a]:hover:bg-secondary/80",
        destructive:
          "team:bg-destructive/10 team:text-destructive team:focus-visible:ring-destructive/20 team:dark:bg-destructive/20 team:dark:focus-visible:ring-destructive/40 team:[a]:hover:bg-destructive/20",
        outline:
          "team:border-border team:text-foreground team:[a]:hover:bg-muted team:[a]:hover:text-muted-foreground",
        ghost:
          "team:hover:bg-muted team:hover:text-muted-foreground team:dark:hover:bg-muted/50",
        link: "team:text-primary team:underline-offset-4 team:hover:underline",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
