import { cn } from "@/lib/utils";

/**
 * Page header: a title, an optional one-line description, and right-aligned
 * actions (at most one primary + one secondary). The page puts 32px below it.
 */
export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        <h1 className="text-title text-foreground">{title}</h1>
        {description && <p className="mt-1.5 text-prose text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-col gap-2 sm:flex-row [&>*]:w-full sm:[&>*]:w-auto">{actions}</div>}
    </div>
  );
}
