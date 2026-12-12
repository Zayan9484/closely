import { Quote, Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";

export type Basis = "stated" | "inferred";

const copy: Record<Basis, { label: string; title: string }> = {
  stated: { label: "Stated", title: "The customer said this. Backed by a verbatim quote." },
  inferred: { label: "Inferred", title: "An AI interpretation of the conversation, not a direct statement." },
};

/**
 * Fact vs interpretation, visible at a glance:
 * "Stated" is a filled neutral badge with a quote icon; "Inferred" is dashed and unfilled.
 */
export function FindingBasis({ basis, className }: { basis: Basis; className?: string }) {
  const Icon = basis === "stated" ? Quote : Sparkles;
  return (
    <span
      title={copy[basis].title}
      className={cn(
        "inline-flex h-5.5 shrink-0 items-center gap-1 rounded-badge px-2 text-caption",
        basis === "stated"
          ? "border border-transparent bg-muted text-foreground"
          : "border border-dashed border-input text-muted-foreground",
        className
      )}
    >
      <Icon className="size-3" aria-hidden="true" />
      {copy[basis].label}
      <span className="sr-only"> — {copy[basis].title}</span>
    </span>
  );
}
