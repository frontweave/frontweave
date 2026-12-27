import * as React from "react"
import { cn } from "cn"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "team:h-8 team:w-full team:min-w-0 team:rounded-lg team:border team:border-input team:bg-transparent team:px-2.5 team:py-1 team:text-base team:transition-colors team:outline-none team:file:inline-flex team:file:h-6 team:file:border-0 team:file:bg-transparent team:file:text-sm team:file:font-medium team:file:text-foreground team:placeholder:text-muted-foreground team:focus-visible:border-ring team:focus-visible:ring-3 team:focus-visible:ring-ring/50 team:disabled:pointer-events-none team:disabled:cursor-not-allowed team:disabled:bg-input/50 team:disabled:opacity-50 team:aria-invalid:border-destructive team:aria-invalid:ring-3 team:aria-invalid:ring-destructive/20 team:md:text-sm team:dark:bg-input/30 team:dark:disabled:bg-input/80 team:dark:aria-invalid:border-destructive/50 team:dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Input }
