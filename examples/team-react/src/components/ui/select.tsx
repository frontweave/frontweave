import * as React from "react"
import { cn } from "cn"
import { usePortalContainer } from "mfe-flow/react"
import { Select as SelectPrimitive } from "radix-ui"
import { ChevronDownIcon, CheckIcon, ChevronUpIcon } from "lucide-react"

function Select({
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Root>) {
  return <SelectPrimitive.Root data-slot="select" {...props} />
}

function SelectGroup({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Group>) {
  return (
    <SelectPrimitive.Group
      data-slot="select-group"
      className={cn("team:scroll-my-1 team:p-1", className)}
      {...props}
    />
  )
}

function SelectValue({
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Value>) {
  return <SelectPrimitive.Value data-slot="select-value" {...props} />
}

function SelectTrigger({
  className,
  size = "default",
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Trigger> & {
  size?: "sm" | "default"
}) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(
        "team:flex team:w-fit team:items-center team:justify-between team:gap-1.5 team:rounded-lg team:border team:border-input team:bg-transparent team:py-2 team:pr-2 team:pl-2.5 team:text-sm team:whitespace-nowrap team:transition-colors team:outline-none team:select-none team:focus-visible:border-ring team:focus-visible:ring-3 team:focus-visible:ring-ring/50 team:disabled:cursor-not-allowed team:disabled:opacity-50 team:aria-invalid:border-destructive team:aria-invalid:ring-3 team:aria-invalid:ring-destructive/20 team:data-placeholder:text-muted-foreground team:data-[size=default]:h-8 team:data-[size=sm]:h-7 team:data-[size=sm]:rounded-[min(var(--radius-md),10px)] team:*:data-[slot=select-value]:line-clamp-1 team:*:data-[slot=select-value]:flex team:*:data-[slot=select-value]:items-center team:*:data-[slot=select-value]:gap-1.5 team:dark:bg-input/30 team:dark:hover:bg-input/50 team:dark:aria-invalid:border-destructive/50 team:dark:aria-invalid:ring-destructive/40 team:[&_svg]:pointer-events-none team:[&_svg]:shrink-0 team:[&_svg:not([class*=size-])]:size-4",
        className
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <ChevronDownIcon className="team:pointer-events-none team:size-4 team:text-muted-foreground" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
}

function SelectContent({
  className,
  children,
  position = "item-aligned",
  align = "center",
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal container={usePortalContainer()}>
      <SelectPrimitive.Content
        data-slot="select-content"
        data-align-trigger={position === "item-aligned"}
        className={cn("team: team: team:relative team:z-50 team:max-h-(--radix-select-content-available-height) team:min-w-36 team:origin-(--radix-select-content-transform-origin) team:overflow-x-hidden team:overflow-y-auto team:rounded-lg team:bg-popover team:text-popover-foreground team:shadow-md team:ring-1 team:ring-foreground/10 team:duration-100 team:data-[align-trigger=true]:animate-none team:data-[side=bottom]:slide-in-from-top-2 team:data-[side=left]:slide-in-from-right-2 team:data-[side=right]:slide-in-from-left-2 team:data-[side=top]:slide-in-from-bottom-2 team:data-open:animate-in team:data-open:fade-in-0 team:data-open:zoom-in-95 team:data-closed:animate-out team:data-closed:fade-out-0 team:data-closed:zoom-out-95", position ==="popper"&&"team:data-[side=bottom]:translate-y-1 team:data-[side=left]:-translate-x-1 team:data-[side=right]:translate-x-1 team:data-[side=top]:-translate-y-1", className )}
        position={position}
        align={align}
        {...props}
      >
        <SelectScrollUpButton />
        <SelectPrimitive.Viewport
          data-position={position}
          className={cn(
            "team:data-[position=popper]:h-(--radix-select-trigger-height) team:data-[position=popper]:w-full team:data-[position=popper]:min-w-(--radix-select-trigger-width)",
            position === "popper" && "team:"
          )}
        >
          {children}
        </SelectPrimitive.Viewport>
        <SelectScrollDownButton />
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  )
}

function SelectLabel({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Label>) {
  return (
    <SelectPrimitive.Label
      data-slot="select-label"
      className={cn("team:px-1.5 team:py-1 team:text-xs team:text-muted-foreground", className)}
      {...props}
    />
  )
}

function SelectItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        "team:relative team:flex team:w-full team:cursor-default team:items-center team:gap-1.5 team:rounded-md team:py-1 team:pr-8 team:pl-1.5 team:text-sm team:outline-hidden team:select-none team:focus:bg-accent team:focus:text-accent-foreground team:not-data-[variant=destructive]:focus:**:text-accent-foreground team:data-disabled:pointer-events-none team:data-disabled:opacity-50 team:[&_svg]:pointer-events-none team:[&_svg]:shrink-0 team:[&_svg:not([class*=size-])]:size-4 team:*:[span]:last:flex team:*:[span]:last:items-center team:*:[span]:last:gap-2",
        className
      )}
      {...props}
    >
      <span className="team:pointer-events-none team:absolute team:right-2 team:flex team:size-4 team:items-center team:justify-center">
        <SelectPrimitive.ItemIndicator>
          <CheckIcon className="team:pointer-events-none" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  )
}

function SelectSeparator({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Separator>) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn("team:pointer-events-none team:-mx-1 team:my-1 team:h-px team:bg-border", className)}
      {...props}
    />
  )
}

function SelectScrollUpButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpButton>) {
  return (
    <SelectPrimitive.ScrollUpButton
      data-slot="select-scroll-up-button"
      className={cn(
        "team:z-10 team:flex team:cursor-default team:items-center team:justify-center team:bg-popover team:py-1 team:[&_svg:not([class*=size-])]:size-4",
        className
      )}
      {...props}
    >
      <ChevronUpIcon
      />
    </SelectPrimitive.ScrollUpButton>
  )
}

function SelectScrollDownButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownButton>) {
  return (
    <SelectPrimitive.ScrollDownButton
      data-slot="select-scroll-down-button"
      className={cn(
        "team:z-10 team:flex team:cursor-default team:items-center team:justify-center team:bg-popover team:py-1 team:[&_svg:not([class*=size-])]:size-4",
        className
      )}
      {...props}
    >
      <ChevronDownIcon
      />
    </SelectPrimitive.ScrollDownButton>
  )
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
}
