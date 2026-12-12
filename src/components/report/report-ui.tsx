"use client";

import { createContext, useContext } from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** Lets any evidence quote open the transcript at its turn. */
export const ReportNavContext = createContext<{ showTurn: (turnId: string) => void; openTab: (tab: string) => void }>({
  showTurn: () => {},
  openTab: () => {},
});
export const useReportNav = () => useContext(ReportNavContext);

/** A titled card used across the report tabs. */
export function ReportCard({
  title,
  icon: Icon,
  description,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: string;
  icon?: LucideIcon;
  description?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("min-w-0 rounded-card border bg-card shadow-card", className)}>
      {title && (
        <header className="flex items-start justify-between gap-3 px-5 pt-5">
          <div className="min-w-0">
            <h3 className="flex items-center gap-2 text-subheading text-foreground">
              {Icon && <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
              {title}
            </h3>
            {description && <p className="mt-1 text-meta text-muted-foreground">{description}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={cn("p-5", title && "pt-4", bodyClassName)}>{children}</div>
    </section>
  );
}

/** Stat tile: icon + label, a big number, context, optional bar. */
export function StatTile({
  icon: Icon,
  label,
  value,
  suffix,
  context,
  children,
  iconClassName,
}: {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  suffix?: React.ReactNode;
  context?: React.ReactNode;
  children?: React.ReactNode;
  iconClassName?: string;
}) {
  return (
    <div className="flex min-w-0 flex-col rounded-card border bg-card shadow-card p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-label text-muted-foreground">{label}</p>
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-control bg-muted text-foreground", iconClassName)} aria-hidden="true">
          <Icon className="size-[18px]" />
        </span>
      </div>
      <p className="mt-1 flex items-baseline gap-1 text-metric text-foreground">
        {value}
        {suffix && <span className="text-meta text-muted-foreground">{suffix}</span>}
      </p>
      {context && <div className="mt-1 text-meta text-muted-foreground">{context}</div>}
      {children && <div className="mt-auto pt-3">{children}</div>}
    </div>
  );
}

/** Shown in a tab whose data isn't available for this report. */
export function Unavailable({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-card border border-dashed px-6 py-12 text-center">
      <Icon className="size-5 text-muted-foreground" aria-hidden="true" />
      <p className="mt-3 text-subheading text-foreground">{title}</p>
      <p className="mt-1 max-w-md text-meta text-muted-foreground">{children}</p>
    </div>
  );
}

export function EmptyNote({ children }: { children: React.ReactNode }) {
  return <p className="rounded-card border border-dashed px-5 py-6 text-center text-body text-muted-foreground">{children}</p>;
}
