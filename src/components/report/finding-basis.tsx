import { Dot } from "@/components/ui/dot";
import { cn } from "@/lib/utils";

export type Basis = "stated" | "inferred";

const copy: Record<Basis, { label: string; title: string }> = {
  stated: { label: "Stated", title: "The customer said this. Backed by a verbatim quote." },
  inferred: { label: "Inferred", title: "An AI interpretation of the conversation, not a direct statement." },
};

/**
 * Fact vs interpretation, as text: "Stated" with a solid dot,
 * "Inferred" (muted) with a hollow dot.
 */
export function FindingBasis({ basis, className }: { basis: Basis; className?: string }) {
  return (
    <span
      title={copy[basis].title}
      className={cn(
        "inline-flex items-center gap-1.5 text-caption",
        basis === "stated" ? "text-foreground" : "text-muted-foreground",
        className
      )}
    >
      <Dot tone={basis === "stated" ? "foreground" : "neutral"} hollow={basis === "inferred"} />
      {copy[basis].label}
      <span className="sr-only"> — {copy[basis].title}</span>
    </span>
  );
}
