import { PreviewBadge } from "@/components/app/preview-badge";
import { isPreviewMode } from "@/lib/preview";
import { cn } from "@/lib/utils";

/**
 * Page title row: title + one muted line on the left; preview badge (desktop)
 * and actions on the right. Actions go full-width under the title on mobile.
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
  const preview = isPreviewMode();
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between", className)}>
      <div className="min-w-0">
        <h1 className="text-page-title text-foreground">{title}</h1>
        {description && <p className="mt-1 text-body text-pretty text-muted-foreground">{description}</p>}
      </div>
      {(actions || preview) && (
        <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center">
          {preview && <PreviewBadge className="hidden lg:inline-flex" />}
          {actions && <div className="flex flex-col gap-2 sm:flex-row [&>*]:w-full sm:[&>*]:w-auto">{actions}</div>}
        </div>
      )}
    </div>
  );
}
