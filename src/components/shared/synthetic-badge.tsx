import { Badge } from "@/components/ui/badge";

/** Required label for any synthetic / illustrative data shown outside preview mode. */
export function SyntheticBadge({
  className,
  label = "Fictional example",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={className}
      title="Fictional data created for demonstration. Not real customer activity."
    >
      {label}
    </Badge>
  );
}
