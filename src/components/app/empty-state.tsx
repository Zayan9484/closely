import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Centred empty state: an icon in a tinted tile, a title, a short description and up to two actions. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  children,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-12 text-center", className)}>
      {Icon && (
        <span className="relative flex size-14 items-center justify-center rounded-card bg-brand-subtle text-brand-text ring-1 ring-brand-muted ring-inset" aria-hidden="true">
          <span className="absolute -inset-3 rounded-[20px] border border-dashed border-border-strong" />
          <Icon className="size-6" />
        </span>
      )}
      <h3 className={cn("text-card-title text-foreground", Icon && "mt-7")}>{title}</h3>
      <p className="mt-1.5 max-w-md text-body text-muted-foreground">{description}</p>
      {children && <div className="mt-6 flex flex-wrap items-center justify-center gap-2">{children}</div>}
    </div>
  );
}
