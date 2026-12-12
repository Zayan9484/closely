import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  children,
  className,
}: {
  label: string;
  value: React.ReactNode;
  detail?: React.ReactNode;
  icon: LucideIcon;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-xl border bg-card p-4 shadow-soft sm:p-5", className)}>
      <div className="flex items-center justify-between">
        <p className="text-[0.8125rem] font-medium text-muted-foreground">{label}</p>
        <Icon className="size-4 text-muted-foreground/70" aria-hidden="true" />
      </div>
      <p className="mt-3 text-[1.75rem] leading-none font-semibold tracking-tight tabular">{value}</p>
      {detail && <p className="mt-2 text-xs text-muted-foreground">{detail}</p>}
      {children}
    </div>
  );
}
