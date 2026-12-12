import { getFindingCategory, type FindingCategoryId } from "@/config/findings";
import { cn } from "@/lib/utils";

export function FindingIcon({
  category,
  className,
  size = "md",
}: {
  category: FindingCategoryId;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const c = getFindingCategory(category);
  const Icon = c.icon;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-lg ring-1 ring-inset",
        c.tint,
        c.text,
        size === "sm" && "size-6 rounded-md [&_svg]:size-3.5",
        size === "md" && "size-8 [&_svg]:size-4",
        size === "lg" && "size-10 [&_svg]:size-5",
        className
      )}
    >
      <Icon aria-hidden="true" />
    </span>
  );
}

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
    <span
      className={cn(
        "inline-flex h-5.5 items-center gap-1.5 rounded-full px-2 text-xs font-medium ring-1 ring-inset",
        c.tint,
        c.text,
        className
      )}
    >
      <span className={cn("size-1.5 rounded-full", c.fill)} aria-hidden="true" />
      {label ?? c.label}
    </span>
  );
}
