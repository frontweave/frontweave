"use client"

import * as React from "react"
import { cn } from "cn"
import { usePortalContainer } from "mfe-flow/react"
import { Dialog as SheetPrimitive } from "radix-ui"

import { Button } from "@/components/ui/button"
import { XIcon } from "lucide-react"

function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" container={usePortalContainer()} {...props} />
}

function SheetOverlay({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  return (
    <SheetPrimitive.Overlay
      data-slot="sheet-overlay"
      className={cn(
        "team:fixed team:inset-0 team:z-50 team:bg-black/10 team:duration-100 team:supports-backdrop-filter:backdrop-blur-xs team:data-open:animate-in team:data-open:fade-in-0 team:data-closed:animate-out team:data-closed:fade-out-0",
        className
      )}
      {...props}
    />
  )
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: "top" | "right" | "bottom" | "left"
  showCloseButton?: boolean
}) {
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        data-side={side}
        className={cn(
          "team:fixed team:z-50 team:flex team:flex-col team:gap-4 team:bg-popover team:bg-clip-padding team:text-sm team:text-popover-foreground team:shadow-lg team:transition team:duration-200 team:ease-in-out team:data-[side=bottom]:inset-x-0 team:data-[side=bottom]:bottom-0 team:data-[side=bottom]:h-auto team:data-[side=bottom]:border-t team:data-[side=left]:inset-y-0 team:data-[side=left]:left-0 team:data-[side=left]:h-full team:data-[side=left]:w-3/4 team:data-[side=left]:border-r team:data-[side=right]:inset-y-0 team:data-[side=right]:right-0 team:data-[side=right]:h-full team:data-[side=right]:w-3/4 team:data-[side=right]:border-l team:data-[side=top]:inset-x-0 team:data-[side=top]:top-0 team:data-[side=top]:h-auto team:data-[side=top]:border-b team:data-[side=left]:sm:max-w-sm team:data-[side=right]:sm:max-w-sm team:data-open:animate-in team:data-open:fade-in-0 team:data-[side=bottom]:data-open:slide-in-from-bottom-10 team:data-[side=left]:data-open:slide-in-from-left-10 team:data-[side=right]:data-open:slide-in-from-right-10 team:data-[side=top]:data-open:slide-in-from-top-10 team:data-closed:animate-out team:data-closed:fade-out-0 team:data-[side=bottom]:data-closed:slide-out-to-bottom-10 team:data-[side=left]:data-closed:slide-out-to-left-10 team:data-[side=right]:data-closed:slide-out-to-right-10 team:data-[side=top]:data-closed:slide-out-to-top-10",
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close data-slot="sheet-close" asChild>
            <Button
              variant="ghost"
              className="team:absolute team:top-3 team:right-3"
              size="icon-sm"
            >
              <XIcon
              />
              <span className="team:sr-only">Close</span>
            </Button>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPortal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("team:flex team:flex-col team:gap-0.5 team:p-4", className)}
      {...props}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("team:mt-auto team:flex team:flex-col team:gap-2 team:p-4", className)}
      {...props}
    />
  )
}

function SheetTitle({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn(
        "team:font-heading team:text-base team:font-medium team:text-foreground",
        className
      )}
      {...props}
    />
  )
}

function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("team:text-sm team:text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
