"use client";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { badgeVariants } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** Compact, clickable "Preview · sample data" marker. Rendered only in preview mode. */
export function PreviewBadge({ className }: { className?: string }) {
  return (
    <Popover>
      <PopoverTrigger className={cn(badgeVariants({ variant: "warning" }), "cursor-pointer", className)}>
        Preview · sample data
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72">
        <p className="text-body text-foreground">
          You&apos;re viewing sample data. Sign-in, saved analyses and billing are not connected yet.
        </p>
      </PopoverContent>
    </Popover>
  );
}
