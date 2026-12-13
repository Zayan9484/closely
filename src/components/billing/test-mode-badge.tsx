import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/**
 * Shown wherever checkout can start while Paddle runs in sandbox, so test
 * billing is never mistaken for live billing.
 */
export function TestModeBadge({ className }: { className?: string }) {
  return (
    <Badge variant="warning" className={cn("shrink-0", className)} title="Paddle sandbox: no real payments are taken">
      Test mode
    </Badge>
  );
}
