import { DotLabel, type DotTone } from "@/components/ui/dot";
import { getFindingCategory, type FindingCategoryId } from "@/config/findings";

const toneMap: Record<"neutral" | "success" | "warning" | "danger", DotTone> = {
  neutral: "neutral",
  success: "success",
  warning: "warning",
  danger: "danger",
};

/** Finding category as text with a coloured dot (no filled pill, no icon). */
export function FindingChip({
  category,
  className,
  label,
}: {
  category: FindingCategoryId;
  className?: string;
  label?: string;
}) {
  const c = getFindingCategory(category);
  return (
    <DotLabel tone={toneMap[c.tone]} className={className ?? "text-muted-foreground"}>
      {label ?? c.label}
    </DotLabel>
  );
}
