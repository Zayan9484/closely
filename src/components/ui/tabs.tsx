"use client"

import * as React from "react"
import { Tabs as TabsPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

function Tabs({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return <TabsPrimitive.Root data-slot="tabs" className={cn("flex flex-col", className)} {...props} />
}

/**
 * Two looks: "line" (page-level navigation: underline on the active tab, a
 * hairline under the row, scrolls sideways on small screens) and "pill"
 * (sub-navigation inside a panel: a segmented control).
 */
function TabsList({
  className,
  variant = "line",
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> & { variant?: "line" | "pill" }) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(
        "group/tabs-list flex items-center",
        variant === "line"
          ? "-mx-5 gap-1 overflow-x-auto border-b px-5 [scrollbar-width:none] lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden"
          : "w-fit max-w-full flex-wrap gap-1 rounded-control bg-muted p-1",
        className
      )}
      {...props}
    />
  )
}

function TabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center gap-1.5 text-button whitespace-nowrap text-muted-foreground transition-colors duration-150 ease-out outline-hidden hover:text-foreground focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 data-[state=active]:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        // line
        "group-data-[variant=line]/tabs-list:h-11 group-data-[variant=line]/tabs-list:px-3 group-data-[variant=line]/tabs-list:after:absolute group-data-[variant=line]/tabs-list:after:inset-x-2 group-data-[variant=line]/tabs-list:after:-bottom-px group-data-[variant=line]/tabs-list:after:h-[3px] group-data-[variant=line]/tabs-list:after:rounded-full group-data-[variant=line]/tabs-list:rounded-t-control group-data-[variant=line]/tabs-list:data-[state=active]:bg-[var(--tone-subtle,transparent)] group-data-[variant=line]/tabs-list:data-[state=active]:text-[var(--tone-text,var(--foreground))] group-data-[variant=line]/tabs-list:data-[state=active]:after:bg-[var(--tone,var(--brand))] group-data-[variant=line]/tabs-list:data-[state=active]:[&_svg]:text-[var(--tone-text,var(--brand-text))]",
        // pill
        "group-data-[variant=pill]/tabs-list:h-7.5 group-data-[variant=pill]/tabs-list:rounded-badge group-data-[variant=pill]/tabs-list:px-2.5 group-data-[variant=pill]/tabs-list:data-[state=active]:bg-card group-data-[variant=pill]/tabs-list:data-[state=active]:shadow-popover group-data-[variant=pill]/tabs-list:data-[state=active]:text-[var(--tone-text,var(--foreground))]",
        className
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn("outline-hidden focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-4 focus-visible:outline-ring", className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent }
