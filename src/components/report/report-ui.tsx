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
    <section className={cn("relative isolate min-w-0 overflow-hidden rounded-card border bg-card shadow-card", className)}>
      {title && (
        <>
          <div
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-24 bg-gradient-to-b from-[var(--tone-subtle,transparent)] to-transparent opacity-80"
            aria-hidden="true"
          />
          <header className="flex items-start justify-between gap-3 px-5 pt-5">
            <div className="flex min-w-0 items-start gap-3">
              {Icon && (
                <span
                  className="flex size-8 shrink-0 items-center justify-center rounded-control bg-[var(--tone-subtle,var(--muted))] text-[var(--tone-text,var(--muted-foreground))] ring-1 ring-[var(--tone,var(--border))]/15 ring-inset"
                  aria-hidden="true"
                >
                  <Icon className="size-4" />
                </span>
              )}
              <div className="min-w-0">
                <h3 className={cn("text-heading text-foreground", Icon && "pt-1")}>{title}</h3>
                {description && <p className="mt-0.5 text-meta text-muted-foreground">{description}</p>}
              </div>
            </div>
            {action}
          </header>
        </>
      )}
      <div className={cn("p-5", title && "pt-4", bodyClassName)}>{children}</div>
    </section>
  );
}

export type StatTone = "brand" | "indigo" | "violet" | "sky" | "success" | "warning" | "danger" | "neutral";

const statTones: Record<StatTone, { wash: string; glow: string; badge: string }> = {
  brand: { wash: "from-brand-subtle", glow: "bg-brand/25", badge: "bg-brand text-ink-foreground" },
  indigo: { wash: "from-indigo-subtle", glow: "bg-indigo/25", badge: "bg-indigo text-ink-foreground" },
  violet: { wash: "from-violet-subtle", glow: "bg-violet/25", badge: "bg-violet text-ink-foreground" },
  sky: { wash: "from-sky-subtle", glow: "bg-sky/25", badge: "bg-sky text-ink-foreground" },
  success: { wash: "from-success-subtle", glow: "bg-success/25", badge: "bg-success text-ink-foreground" },
  warning: { wash: "from-warning-subtle", glow: "bg-warning/25", badge: "bg-warning text-ink-foreground" },
  danger: { wash: "from-destructive-subtle", glow: "bg-destructive/25", badge: "bg-destructive text-ink-foreground" },
  neutral: { wash: "from-muted", glow: "bg-muted-foreground/10", badge: "bg-muted text-muted-foreground" },
};

/** Stat tile: a tone wash and glowing icon badge, a big number, context, optional bar. */
export function StatTile({
  icon: Icon,
  label,
  value,
  suffix,
  context,
  children,
  tone = "neutral",
}: {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  suffix?: React.ReactNode;
  context?: React.ReactNode;
  children?: React.ReactNode;
  tone?: StatTone;
}) {
  const t = statTones[tone];
  return (
    <div className="group relative isolate flex min-w-0 flex-col overflow-hidden rounded-card border bg-card p-5 shadow-card transition-[box-shadow,transform] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-card-hover">
      <div className={cn("pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br via-card/60 to-card", t.wash)} aria-hidden="true" />
      <div className={cn("pointer-events-none absolute -top-12 -right-12 -z-10 size-32 rounded-full blur-2xl", t.glow)} aria-hidden="true" />
      <div className="flex items-start justify-between gap-3">
        <p className="text-eyebrow text-muted-foreground">{label}</p>
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-control shadow-button", t.badge)} aria-hidden="true">
          <Icon className="size-[18px]" />
        </span>
      </div>
      <p className="mt-2 flex items-baseline gap-1 text-metric-xl text-foreground">
        {value}
        {suffix && <span className="text-heading text-muted-foreground">{suffix}</span>}
      </p>
      {context && <div className="mt-2 text-meta text-muted-foreground">{context}</div>}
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
