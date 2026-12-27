import * as React from "react"
import { cn } from "cn"
import { usePortalContainer } from "mfe-flow/react"
import { AlertDialog as AlertDialogPrimitive } from "radix-ui"

import { Button } from "@/components/ui/button"

function AlertDialog({
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Root>) {
  return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />
}

function AlertDialogTrigger({
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Trigger>) {
  return (
    <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />
  )
}

function AlertDialogPortal({
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Portal>) {
  return (
    <AlertDialogPrimitive.Portal data-slot="alert-dialog-portal" container={usePortalContainer()} {...props} />
  )
}

function AlertDialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Overlay>) {
  return (
    <AlertDialogPrimitive.Overlay
      data-slot="alert-dialog-overlay"
      className={cn(
        "team:fixed team:inset-0 team:z-50 team:bg-black/10 team:duration-100 team:supports-backdrop-filter:backdrop-blur-xs team:data-open:animate-in team:data-open:fade-in-0 team:data-closed:animate-out team:data-closed:fade-out-0",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogContent({
  className,
  size = "default",
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Content> & {
  size?: "default" | "sm"
}) {
  return (
    <AlertDialogPortal>
      <AlertDialogOverlay />
      <AlertDialogPrimitive.Content
        data-slot="alert-dialog-content"
        data-size={size}
        className={cn(
          "team:group/alert-dialog-content team:fixed team:top-1/2 team:left-1/2 team:z-50 team:grid team:w-full team:-translate-x-1/2 team:-translate-y-1/2 team:gap-4 team:rounded-xl team:bg-popover team:p-4 team:text-popover-foreground team:ring-1 team:ring-foreground/10 team:duration-100 team:outline-none team:data-[size=default]:max-w-xs team:data-[size=sm]:max-w-xs team:data-[size=default]:sm:max-w-sm team:data-open:animate-in team:data-open:fade-in-0 team:data-open:zoom-in-95 team:data-closed:animate-out team:data-closed:fade-out-0 team:data-closed:zoom-out-95",
          className
        )}
        {...props}
      />
    </AlertDialogPortal>
  )
}

function AlertDialogHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn(
        "team:grid team:grid-rows-[auto_1fr] team:place-items-center team:gap-1.5 team:text-center team:has-data-[slot=alert-dialog-media]:grid-rows-[auto_auto_1fr] team:has-data-[slot=alert-dialog-media]:gap-x-4 team:sm:group-data-[size=default]/alert-dialog-content:place-items-start team:sm:group-data-[size=default]/alert-dialog-content:text-left team:sm:group-data-[size=default]/alert-dialog-content:has-data-[slot=alert-dialog-media]:grid-rows-[auto_1fr]",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn(
        "team:-mx-4 team:-mb-4 team:flex team:flex-col-reverse team:gap-2 team:rounded-b-xl team:border-t team:bg-muted/50 team:p-4 team:group-data-[size=sm]/alert-dialog-content:grid team:group-data-[size=sm]/alert-dialog-content:grid-cols-2 team:sm:flex-row team:sm:justify-end",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogMedia({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-media"
      className={cn(
        "team:mb-2 team:inline-flex team:size-10 team:items-center team:justify-center team:rounded-md team:bg-muted team:sm:group-data-[size=default]/alert-dialog-content:row-span-2 team:*:[svg:not([class*=size-])]:size-6",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Title>) {
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={cn(
        "team:font-heading team:text-base team:font-medium team:sm:group-data-[size=default]/alert-dialog-content:group-has-data-[slot=alert-dialog-media]/alert-dialog-content:col-start-2",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Description>) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn(
        "team:text-sm team:text-balance team:text-muted-foreground team:md:text-pretty team:*:[a]:underline team:*:[a]:underline-offset-3 team:*:[a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogAction({
  className,
  variant = "default",
  size = "default",
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Action> &
  Pick<React.ComponentProps<typeof Button>, "variant" | "size">) {
  return (
    <Button variant={variant} size={size} asChild>
      <AlertDialogPrimitive.Action
        data-slot="alert-dialog-action"
        className={cn(className)}
        {...props}
      />
    </Button>
  )
}

function AlertDialogCancel({
  className,
  variant = "outline",
  size = "default",
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Cancel> &
  Pick<React.ComponentProps<typeof Button>, "variant" | "size">) {
  return (
    <Button variant={variant} size={size} asChild>
      <AlertDialogPrimitive.Cancel
        data-slot="alert-dialog-cancel"
        className={cn(className)}
        {...props}
      />
    </Button>
  )
}

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogTitle,
  AlertDialogTrigger,
}
