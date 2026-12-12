import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Centred empty state: at most one 20px muted icon, a title, a short description and one action. */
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
      {Icon && <Icon className="size-5 text-muted-foreground" aria-hidden="true" />}
      <h3 className={cn("text-subheading text-foreground", Icon && "mt-3")}>{title}</h3>
      <p className="mt-1 max-w-sm text-meta text-muted-foreground">{description}</p>
      {children && <div className="mt-5 flex flex-wrap items-center justify-center gap-2">{children}</div>}
    </div>
  );
}
