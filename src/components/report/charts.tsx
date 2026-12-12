"use client";

import { useState } from "react";

import type { AnalysisResult, CallDimension } from "@/lib/ai/schema";
import { cn } from "@/lib/utils";

/**
 * Small, dependency-free charts for the report. Colors come from the
 * --chart-* tokens (validated for color-vision deficiency and contrast in
 * light and dark). Every chart has a legend or direct labels, a hover/focus
 * tooltip and a screen-reader table.
 */

type Segment = NonNullable<AnalysisResult["sentiment"]>["segments"][number];

function Tooltip({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role="tooltip"
      className={cn(
        "pointer-events-none absolute z-20 w-max max-w-56 rounded-control border bg-popover px-2.5 py-1.5 text-meta text-popover-foreground shadow-popover",
        className,
      )}
    >
      {children}
    </div>
  );
}

function SrTable({
  caption,
  head,
  rows,
}: {
  caption: string;
  head: string[];
  rows: (string | number)[][];
}) {
  // sr-only on the wrapper: tables ignore the width clamp, so clip a div instead.
  return (
    <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Diverging columns: the customer's sentiment per phase, -100 to 100, around a zero baseline. */
export function SentimentChart({ segments }: { segments: Segment[] }) {
  const [active, setActive] = useState<number | null>(null);
  if (!segments.length) return null;
  const half = 72; // px above and below the baseline

  return (
    <figure className="min-w-0">
      <div className="flex gap-3">
        {/* Y axis */}
        <div
          className="flex w-14 shrink-0 flex-col justify-between py-0 text-right text-meta text-muted-foreground"
          style={{ height: half * 2 }}
          aria-hidden="true"
        >
          <span>Positive</span>
          <span>Neutral</span>
          <span>Negative</span>
        </div>
        <div className="relative min-w-0 flex-1" style={{ height: half * 2 }}>
          {/* grid */}
          <div
            className="absolute inset-x-0 top-0 border-t"
            aria-hidden="true"
          />
          <div
            className="absolute inset-x-0 border-t border-foreground/25"
            style={{ top: half }}
            aria-hidden="true"
          />
          <div
            className="absolute inset-x-0 bottom-0 border-t"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 flex items-stretch gap-0.5"
            aria-hidden="true"
          >
            {segments.map((s, i) => {
              const h = Math.max(2, (Math.abs(s.score) / 100) * half);
              const positive = s.score >= 0;
              return (
                <div
                  key={i}
                  className="relative flex flex-1 justify-center"
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive((a) => (a === i ? null : a))}
                >
                  <div
                    className={cn(
                      "absolute w-full max-w-6 transition-opacity duration-150",
                      positive
                        ? "rounded-t-[4px] bg-chart-positive"
                        : "rounded-b-[4px] bg-chart-negative",
                      active !== null && active !== i && "opacity-40",
                    )}
                    style={
                      positive
                        ? { bottom: half, height: h }
                        : { top: half, height: h }
                    }
                  />
                  {active === i && (
                    <Tooltip
                      className={cn(
                        "left-1/2 -translate-x-1/2",
                        positive
                          ? "bottom-[calc(50%+0.5rem)]"
                          : "top-[calc(50%+0.5rem)]",
                      )}
                    >
                      <p className="text-label text-foreground">
                        {s.label} · {s.score > 0 ? "+" : ""}
                        {s.score}
                      </p>
                      <p className="text-muted-foreground">
                        {s.start_turn}–{s.end_turn}: {s.note}
                      </p>
                    </Tooltip>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {/* X labels */}
      <div className="mt-2 flex gap-3" aria-hidden="true">
        <div className="w-14 shrink-0" />
        <div className="flex min-w-0 flex-1 gap-0.5">
          {segments.map((s, i) => (
            <p
              key={i}
              className="line-clamp-2 min-w-0 flex-1 text-center text-caption break-words text-muted-foreground"
              title={s.label}
            >
              {s.label}
            </p>
          ))}
        </div>
      </div>
      <SrTable
        caption="Customer sentiment by phase of the conversation, from -100 to 100"
        head={["Phase", "Turns", "Sentiment", "What drove it"]}
        rows={segments.map((s) => [
          s.label,
          `${s.start_turn}–${s.end_turn}`,
          s.score,
          s.note,
        ])}
      />
    </figure>
  );
}

const DIMENSION_LABELS: Record<CallDimension, string> = {
  discovery: "Discovery",
  active_listening: "Active listening",
  value_communication: "Value communication",
  objection_handling: "Objection handling",
  next_steps: "Next steps",
};

/** Horizontal bars, 0–10 per coaching dimension, value at the tip. */
export function DimensionBars({
  dimensions,
}: {
  dimensions: NonNullable<AnalysisResult["call_score"]>["dimensions"];
}) {
  const keys = Object.keys(DIMENSION_LABELS) as CallDimension[];
  return (
    <figure>
      <ul className="space-y-3.5">
        {keys.map((k) => {
          const d = dimensions[k];
          return (
            <li
              key={k}
              className="group/dim grid grid-cols-[9.5rem_minmax(0,1fr)_2rem] items-center gap-3"
              title={d.rationale}
            >
              <span className="truncate text-body text-foreground">
                {DIMENSION_LABELS[k]}
              </span>
              <span className="h-2 rounded-full bg-muted" aria-hidden="true">
                <span
                  className="block h-full rounded-full bg-chart-rep"
                  style={{ width: `${d.score * 10}%` }}
                />
              </span>
              <span className="text-right text-label text-foreground tabular">
                {d.score}
              </span>
            </li>
          );
        })}
      </ul>
      <SrTable
        caption="Call score by dimension, 0 to 10"
        head={["Dimension", "Score", "Why"]}
        rows={keys.map((k) => [
          DIMENSION_LABELS[k],
          dimensions[k].score,
          dimensions[k].rationale,
        ])}
      />
    </figure>
  );
}

export { DIMENSION_LABELS };

/** Legend swatch + label + value. */
function LegendItem({
  className,
  label,
  value,
}: {
  className: string;
  label: string;
  value?: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 text-meta text-muted-foreground">
      <span
        className={cn("size-2.5 rounded-[3px]", className)}
        aria-hidden="true"
      />
      {label}
      {value && (
        <span className="text-label text-foreground tabular">{value}</span>
      )}
    </span>
  );
}

/** Who talked how much: one stacked bar, customer vs rep. */
export function TalkShareBar({
  share,
}: {
  share: { rep: number; customer: number; other: number };
}) {
  const parts = [
    {
      key: "customer",
      label: "Customer",
      value: share.customer,
      className: "bg-chart-customer",
    },
    { key: "rep", label: "Rep", value: share.rep, className: "bg-chart-rep" },
    {
      key: "other",
      label: "Other",
      value: share.other,
      className: "bg-muted-foreground/40",
    },
  ].filter((p) => p.value > 0);
  return (
    <figure>
      <div
        className="flex h-2.5 gap-0.5 overflow-hidden rounded-full"
        aria-hidden="true"
      >
        {parts.map((p) => (
          <span
            key={p.key}
            className={p.className}
            style={{ width: `${p.value}%` }}
            title={`${p.label} ${Math.round(p.value)}%`}
          />
        ))}
      </div>
      <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
        {parts.map((p) => (
          <LegendItem
            key={p.key}
            className={p.className}
            label={p.label}
            value={`${Math.round(p.value)}%`}
          />
        ))}
      </figcaption>
    </figure>
  );
}

/** 100%-stacked columns: the talk balance across ten slices of the conversation. */
export function TalkTimeline({
  timeline,
}: {
  timeline: NonNullable<
    NonNullable<AnalysisResult["metrics"]>["talk_timeline"]
  >;
}) {
  const [active, setActive] = useState<number | null>(null);
  const height = 96;
  return (
    <figure>
      <div
        className="flex items-end gap-0.5"
        style={{ height }}
        aria-hidden="true"
      >
        {timeline.map((s, i) => {
          const total = s.rep + s.customer + s.other || 1;
          const customer = (s.customer / total) * 100;
          const rep = (s.rep / total) * 100;
          return (
            <div
              key={i}
              className="relative flex h-full flex-1 flex-col justify-end gap-0.5"
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive((a) => (a === i ? null : a))}
            >
              <span
                className={cn(
                  "rounded-t-[4px] bg-chart-customer",
                  active !== null && active !== i && "opacity-40",
                )}
                style={{ height: `${customer}%` }}
              />
              <span
                className={cn(
                  "bg-chart-rep",
                  active !== null && active !== i && "opacity-40",
                )}
                style={{ height: `${rep}%` }}
              />
              {active === i && (
                <Tooltip className="bottom-[calc(100%+0.5rem)] left-1/2 -translate-x-1/2">
                  <p className="text-label text-foreground">
                    Part {i + 1} of {timeline.length}
                  </p>
                  <p className="text-muted-foreground tabular">
                    Customer {Math.round(customer)}% · Rep {Math.round(rep)}%
                  </p>
                </Tooltip>
              )}
            </div>
          );
        })}
      </div>
      <div
        className="mt-1.5 flex justify-between text-caption text-muted-foreground"
        aria-hidden="true"
      >
        <span>Start</span>
        <span>End</span>
      </div>
      <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
        <LegendItem className="bg-chart-customer" label="Customer" />
        <LegendItem className="bg-chart-rep" label="Rep" />
      </figcaption>
      <SrTable
        caption="Share of words by side across the conversation"
        head={["Part", "Customer words", "Rep words"]}
        rows={timeline.map((s, i) => [i + 1, s.customer, s.rep])}
      />
    </figure>
  );
}

/** Thin 0–100 bar for stat tiles. */
export function ScoreBar({
  value,
  className,
  label,
}: {
  value: number;
  className?: string;
  label: string;
}) {
  return (
    <div
      className="h-1 overflow-hidden rounded-xs bg-muted"
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
    >
      <div
        className={cn("h-full rounded-xs", className ?? "bg-brand")}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}
