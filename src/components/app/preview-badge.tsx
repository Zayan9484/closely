"use client";

import { Eye } from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/** Compact, clickable "Preview · sample data" marker. Rendered only in preview mode. */
export function PreviewBadge({ className }: { className?: string }) {
  return (
    <Popover>
      <PopoverTrigger
        className={cn(
          "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-badge bg-warning-subtle px-2 text-caption text-warning transition-colors duration-150 outline-none hover:bg-warning-subtle/70 focus-visible:ring-2 focus-visible:ring-ring/30",
          className
        )}
      >
        <Eye className="size-3.5" aria-hidden="true" />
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
