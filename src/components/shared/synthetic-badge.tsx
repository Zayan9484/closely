import { FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

/** Required label for any synthetic / illustrative data shown in the product. */
export function SyntheticBadge({
  className,
  label = "Synthetic",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-1 rounded-full border border-dashed border-foreground/20 bg-background/60 px-2 font-mono text-[0.625rem] font-medium tracking-wider text-muted-foreground uppercase",
        className
      )}
      title="Fictional data created for demonstration. Not real customer activity."
    >
      <FlaskConical className="size-3" aria-hidden="true" />
      {label}
    </span>
  );
}
