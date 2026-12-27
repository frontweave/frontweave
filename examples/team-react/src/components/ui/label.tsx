"use client"

import * as React from "react"
import { cn } from "cn"
import { Label as LabelPrimitive } from "radix-ui"

function Label({
  className,
  ...props
}: React.ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        "team:flex team:items-center team:gap-2 team:text-sm team:leading-none team:font-medium team:select-none team:group-data-[disabled=true]:pointer-events-none team:group-data-[disabled=true]:opacity-50 team:peer-disabled:cursor-not-allowed team:peer-disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

export { Label }
