import { Badge } from "@/components/ui/badge";
import { getFindingCategory, type FindingCategoryId } from "@/config/findings";

/** Small category badge (icon + label). Colour only where the category carries meaning. */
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
  const Icon = c.icon;
  return (
    <Badge variant={c.tone} className={className}>
      <Icon aria-hidden="true" />
      {label ?? c.label}
    </Badge>
  );
}
