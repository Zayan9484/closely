import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon: Icon,
  title,
  description,
  children,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-14 text-center", className)}>
      <div className="relative isolate">
        <div className="absolute inset-0 -z-10 scale-[2.2] rounded-full bg-[radial-gradient(circle,var(--color-brand-subtle),transparent_70%)]" />
        <span className="flex size-12 items-center justify-center rounded-xl border bg-card shadow-soft">
          <Icon className="size-5 text-foreground/70" aria-hidden="true" />
        </span>
      </div>
      <h3 className="mt-5 text-base font-semibold">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-pretty text-muted-foreground">{description}</p>
      {children && <div className="mt-6 flex flex-wrap items-center justify-center gap-2">{children}</div>}
    </div>
  );
}
