import type { LucideIcon } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export type KpiTone = "brand" | "indigo" | "violet" | "sky" | "success" | "warning";

const tones: Record<KpiTone, { wash: string; glow: string; badge: string; stroke: string }> = {
  brand: { wash: "from-brand-subtle", glow: "bg-brand/25", badge: "bg-brand", stroke: "stroke-brand" },
  indigo: { wash: "from-indigo-subtle", glow: "bg-indigo/25", badge: "bg-indigo", stroke: "stroke-indigo" },
  violet: { wash: "from-violet-subtle", glow: "bg-violet/25", badge: "bg-violet", stroke: "stroke-violet" },
  sky: { wash: "from-sky-subtle", glow: "bg-sky/25", badge: "bg-sky", stroke: "stroke-sky" },
  success: { wash: "from-success-subtle", glow: "bg-success/25", badge: "bg-success", stroke: "stroke-success" },
  warning: { wash: "from-warning-subtle", glow: "bg-warning/25", badge: "bg-warning", stroke: "stroke-warning" },
};

/** Progress ring in the card's colour, with the percentage in the middle. */
function Ring({ value, tone, label }: { value: number; tone: KpiTone; label: string }) {
  const size = 52;
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="relative shrink-0" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v)}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="5" className="stroke-muted" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          className={cn("transition-[stroke-dasharray] duration-500 ease-out", tones[tone].stroke)}
          strokeDasharray={`${(v / 100) * c} ${c}`}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-caption text-foreground tabular">{Math.round(v)}%</span>
    </div>
  );
}

/**
 * KPI tile: a soft colour wash in the card's tone, a glowing icon badge,
 * a mono label, a large metric with an optional progress ring, and one
 * context line.
 */
export function KpiCard({
  icon: Icon,
  tone = "brand",
  label,
  value,
  meter,
  context,
  children,
  className,
}: {
  icon?: LucideIcon;
  tone?: KpiTone;
  label: string;
  value: React.ReactNode;
  /** 0–100, drawn as a ring beside the value. */
  meter?: { value: number; label: string } | null;
  context?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  const t = tones[tone];
  return (
    <div
      className={cn(
        "group relative isolate overflow-hidden rounded-card border bg-card p-5 shadow-card transition-[box-shadow,transform,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-border-strong hover:shadow-card-hover",
        className
      )}
    >
      <div className={cn("pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br via-card/60 to-card", t.wash)} aria-hidden="true" />
      <div className={cn("pointer-events-none absolute -top-12 -right-12 -z-10 size-36 rounded-full blur-2xl transition-opacity duration-300 group-hover:opacity-80", t.glow)} aria-hidden="true" />

      <div className="flex items-center justify-between gap-3">
        <p className="text-eyebrow text-muted-foreground">{label}</p>
        {Icon && (
          <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-control text-ink-foreground shadow-button ring-1 ring-ink-foreground/20 ring-inset", t.badge)} aria-hidden="true">
            <Icon className="size-[18px]" />
          </span>
        )}
      </div>

      <div className="mt-4 flex items-end justify-between gap-3">
        <div className="flex min-w-0 items-baseline gap-2 text-metric-xl text-foreground">{value}</div>
        {meter && <Ring value={meter.value} tone={tone} label={meter.label} />}
      </div>
      {children}
      {context && <p className="mt-3 text-meta text-muted-foreground">{context}</p>}
    </div>
  );
}

export function KpiCardSkeleton() {
  return (
    <div className="rounded-card border bg-card p-5 shadow-card" aria-hidden="true">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="size-9" />
      </div>
      <div className="mt-4 flex items-end justify-between">
        <Skeleton className="h-10 w-20" />
        <Skeleton className="size-13 rounded-full" />
      </div>
      <Skeleton className="mt-3 h-4.5 w-40" />
    </div>
  );
}
