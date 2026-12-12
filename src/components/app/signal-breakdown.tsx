import { findingCategories, type FindingCategoryId } from "@/config/findings";
import { cn } from "@/lib/utils";

const CHARTED: FindingCategoryId[] = [
  "buying-signal",
  "pain-point",
  "objection",
  "missed-opportunity",
  "competitor",
];

/**
 * Horizontal bar breakdown of findings by category across all analyses.
 * With no data it renders a muted placeholder rather than fake values.
 */
export function SignalBreakdown({
  counts,
  className,
}: {
  counts: Partial<Record<FindingCategoryId, number>>;
  className?: string;
}) {
  const rows = findingCategories.filter((c) => CHARTED.includes(c.id));
  const max = Math.max(0, ...rows.map((r) => counts[r.id] ?? 0));
  const empty = max === 0;

  return (
    <div className={className}>
      <ul className="space-y-3.5">
        {rows.map((row) => {
          const value = counts[row.id] ?? 0;
          const width = empty ? 0 : (value / max) * 100;
          return (
            <li key={row.id}>
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 font-medium text-foreground/80">
                  <span className={cn("size-2 rounded-[3px]", row.fill, empty && "opacity-30")} aria-hidden="true" />
                  {row.label}
                </span>
                <span className="text-muted-foreground tabular">{empty ? "—" : value}</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-foreground/6">
                <div
                  className={cn("h-full rounded-full transition-[width] duration-700", row.fill)}
                  style={{ width: `${width}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
      {empty && (
        <p className="mt-4 text-xs text-pretty text-muted-foreground">
          Counts appear here once you&apos;ve analysed your first conversation.
        </p>
      )}
    </div>
  );
}
