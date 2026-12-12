"use client";

import { useState } from "react";
import { CircleCheck, TriangleAlert } from "lucide-react";

import type { AnalysisResult, CallDimension } from "@/lib/ai/schema";
import { REP_TALK_RANGE, talkVerdict, type TimelineTurn, type TopicShare } from "@/lib/insights";
import { cn } from "@/lib/utils";

/**
 * Dependency-free report charts. Colors come from the --chart-* tokens
 * (dataviz reference hues, validated for color-vision deficiency and
 * contrast in both themes): customer = aqua, rep = violet, sentiment =
 * blue (positive) / red (negative), single measures = blue. Every chart has
 * a legend or direct labels, hover/focus details and a screen-reader table.
 */

type Segment = NonNullable<AnalysisResult["sentiment"]>["segments"][number];
type Moment = NonNullable<AnalysisResult["key_moments"]>[number];

function Tip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      role="tooltip"
      className={cn(
        "pointer-events-none absolute z-20 w-max max-w-64 rounded-control border bg-popover px-2.5 py-1.5 text-left text-meta text-popover-foreground shadow-popover",
        className
      )}
    >
      {children}
    </div>
  );
}

function SrTable({ caption, head, rows }: { caption: string; head: string[]; rows: (string | number)[][] }) {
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

function Swatch({ className, label, value }: { className: string; label: string; value?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-meta text-muted-foreground">
      <span className={cn("size-2.5 rounded-[3px]", className)} aria-hidden="true" />
      {label}
      {value && <span className="text-label text-foreground tabular">{value}</span>}
    </span>
  );
}

/** Position of a turn (0–1) along the call, from the speaker timeline. */
function positionOf(timeline: TimelineTurn[], turnId: string, edge: "start" | "end" | "mid" = "mid") {
  const t = timeline.find((x) => x.id === turnId);
  if (!t) return null;
  return edge === "start" ? t.start : edge === "end" ? t.start + t.width : t.start + t.width / 2;
}

// ---------------------------------------------------------------------------

/**
 * Sentiment through the call: one block per phase, as wide as the phase's
 * share of the conversation, rising above or dropping below the neutral line
 * (blue = positive, red = negative). Key moments are pinned on top.
 */
export function SentimentTimeline({
  segments,
  timeline,
  moments = [],
  onSelectTurn,
}: {
  segments: Segment[];
  timeline: TimelineTurn[];
  moments?: Moment[];
  onSelectTurn?: (turnId: string) => void;
}) {
  const [active, setActive] = useState<number | null>(null);
  const half = 64;
  const blocks = segments
    .map((s) => ({ s, a: positionOf(timeline, s.start_turn, "start"), b: positionOf(timeline, s.end_turn, "end") }))
    .filter((x): x is { s: Segment; a: number; b: number } => x.a !== null && x.b !== null);
  if (!blocks.length) return null;
  const pins = moments
    .map((m) => ({ m, x: positionOf(timeline, m.evidence[0]?.turn_id ?? "", "mid") }))
    .filter((p): p is { m: Moment; x: number } => p.x !== null);

  return (
    <figure className="min-w-0">
      <div className="flex gap-3">
        <div className="flex w-16 shrink-0 flex-col justify-between text-right text-caption text-muted-foreground" style={{ height: half * 2 }} aria-hidden="true">
          <span>Positive</span>
          <span>Neutral</span>
          <span>Negative</span>
        </div>
        <div className="relative min-w-0 flex-1" style={{ height: half * 2 }}>
          {/* Zones and gridlines */}
          <div className="absolute inset-x-0 top-0 rounded-t-control bg-chart-positive/[0.04]" style={{ height: half }} aria-hidden="true" />
          <div className="absolute inset-x-0 bottom-0 rounded-b-control bg-chart-negative/[0.04]" style={{ height: half }} aria-hidden="true" />
          <div className="absolute inset-x-0 border-t border-dashed border-foreground/25" style={{ top: half }} aria-hidden="true" />
          {blocks.map(({ s, a, b }, i) => {
            const h = Math.max(3, (Math.abs(s.score) / 100) * (half - 6));
            const positive = s.score >= 0;
            return (
              <button
                key={i}
                type="button"
                className="group absolute top-0 h-full outline-hidden focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring"
                style={{ left: `calc(${a * 100}% + 1px)`, width: `calc(${(b - a) * 100}% - 2px)` }}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive((x) => (x === i ? null : x))}
                onFocus={() => setActive(i)}
                onBlur={() => setActive((x) => (x === i ? null : x))}
                onClick={() => onSelectTurn?.(s.start_turn)}
                aria-label={`${s.label}: sentiment ${s.score}, turns ${s.start_turn} to ${s.end_turn}`}
              >
                <span
                  className={cn(
                    "absolute inset-x-0 transition-opacity duration-150",
                    positive ? "rounded-t-[4px] bg-chart-positive" : "rounded-b-[4px] bg-chart-negative",
                    active !== null && active !== i && "opacity-35"
                  )}
                  style={positive ? { bottom: half, height: h } : { top: half, height: h }}
                />
                {active === i && (
                  <Tip className={cn("left-1/2 -translate-x-1/2", positive ? "top-[calc(50%+0.5rem)]" : "bottom-[calc(50%+0.5rem)]")}>
                    <span className="block text-label text-foreground">
                      {s.label} · {s.score > 0 ? "+" : ""}
                      {s.score}
                    </span>
                    <span className="block text-muted-foreground">
                      {s.start_turn}–{s.end_turn}: {s.note}
                    </span>
                  </Tip>
                )}
              </button>
            );
          })}
          {/* Key-moment pins */}
          {pins.map(({ m, x }, i) => (
            <span
              key={i}
              className={cn(
                "pointer-events-none absolute -top-1.5 size-3 -translate-x-1/2 rounded-full border-2 border-card",
                m.type === "positive" ? "bg-chart-positive" : "bg-chart-negative"
              )}
              style={{ left: `${x * 100}%` }}
              title={m.title}
              aria-hidden="true"
            />
          ))}
        </div>
      </div>
      {/* Phase labels on the same time axis */}
      <div className="mt-2 flex gap-3" aria-hidden="true">
        <div className="w-16 shrink-0" />
        <div className="relative h-8 min-w-0 flex-1">
          {blocks.map(({ s, a, b }, i) => (
            <p
              key={i}
              className="absolute top-0 line-clamp-2 px-0.5 text-center text-caption break-words text-muted-foreground"
              style={{ left: `${a * 100}%`, width: `${(b - a) * 100}%` }}
              title={s.label}
            >
              {s.label}
            </p>
          ))}
        </div>
      </div>
      <figcaption className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 pl-19">
        <Swatch className="bg-chart-positive" label="Positive" />
        <Swatch className="bg-chart-negative" label="Negative" />
        {pins.length > 0 && <span className="text-meta text-muted-foreground">Dots mark key moments</span>}
        <span className="text-meta text-muted-foreground">Width = share of the call</span>
      </figcaption>
      <SrTable
        caption="Customer sentiment by phase of the conversation, from -100 to 100"
        head={["Phase", "Turns", "Sentiment", "What drove it"]}
        rows={blocks.map(({ s }) => [s.label, `${s.start_turn}–${s.end_turn}`, s.score, s.note])}
      />
    </figure>
  );
}

// ---------------------------------------------------------------------------

/** Who spoke when: two lanes (customer, rep), each turn a block as long as it took. Click a block to read it. */
export function SpeakerLanes({ timeline, onSelectTurn }: { timeline: TimelineTurn[]; onSelectTurn?: (turnId: string) => void }) {
  const [active, setActive] = useState<string | null>(null);
  const lanes = [
    { role: "customer" as const, label: "Customer", className: "bg-chart-customer" },
    { role: "rep" as const, label: "Rep", className: "bg-chart-rep" },
  ];
  const hasOther = timeline.some((t) => t.role === "other");
  if (hasOther) lanes.push({ role: "other" as never, label: "Other", className: "bg-muted-foreground/50" });

  return (
    <figure>
      <div className="space-y-1.5">
        {lanes.map((lane) => (
          <div key={lane.role} className="flex items-center gap-3">
            <span className="w-16 shrink-0 text-right text-caption text-muted-foreground">{lane.label}</span>
            <div className="relative h-6 min-w-0 flex-1 rounded-badge bg-muted">
              {timeline
                .filter((t) => t.role === lane.role)
                .map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={cn(
                      "absolute inset-y-0 rounded-[2px] outline-hidden transition-opacity duration-150 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-1 focus-visible:outline-ring",
                      lane.className,
                      active && active !== t.id && "opacity-40"
                    )}
                    style={{ left: `${t.start * 100}%`, width: `max(2px, calc(${t.width * 100}% - 1px))` }}
                    onMouseEnter={() => setActive(t.id)}
                    onMouseLeave={() => setActive((x) => (x === t.id ? null : x))}
                    onFocus={() => setActive(t.id)}
                    onBlur={() => setActive((x) => (x === t.id ? null : x))}
                    onClick={() => onSelectTurn?.(t.id)}
                    aria-label={`${t.id}, ${t.speaker}`}
                  >
                    {active === t.id && (
                      <Tip className="bottom-[calc(100%+0.4rem)] left-1/2 -translate-x-1/2">
                        <span className="block text-label text-foreground">
                          {t.id} · {t.speaker}
                        </span>
                        <span className="block text-muted-foreground">Select to read this turn</span>
                      </Tip>
                    )}
                  </button>
                ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between pl-19 text-caption text-muted-foreground" aria-hidden="true">
        <span>Start</span>
        <span>End</span>
      </div>
      <SrTable caption="Turns in order, by speaker" head={["Turn", "Speaker", "Share of the call"]} rows={timeline.map((t) => [t.id, t.speaker, `${Math.round(t.width * 1000) / 10}%`])} />
    </figure>
  );
}

// ---------------------------------------------------------------------------

const DIMENSION_LABELS: Record<CallDimension, string> = {
  discovery: "Discovery",
  active_listening: "Active listening",
  value_communication: "Value communication",
  objection_handling: "Objection handling",
  next_steps: "Next steps",
};
export { DIMENSION_LABELS };

/** Horizontal bars on a 0–10 scale with tick marks, value at the tip. */
export function DimensionBars({ dimensions }: { dimensions: NonNullable<AnalysisResult["call_score"]>["dimensions"] }) {
  const keys = Object.keys(DIMENSION_LABELS) as CallDimension[];
  return (
    <figure>
      <ul className="space-y-4">
        {keys.map((k) => {
          const d = dimensions[k];
          return (
            <li key={k}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-body text-foreground">{DIMENSION_LABELS[k]}</span>
                <span className="text-label text-foreground tabular">
                  {d.score}
                  <span className="text-meta text-muted-foreground">/10</span>
                </span>
              </div>
              <div className="relative mt-1.5 h-2 rounded-full bg-muted" aria-hidden="true">
                <div className="h-full rounded-full bg-chart-score" style={{ width: `${d.score * 10}%` }} />
                {[2, 4, 6, 8].map((t) => (
                  <span key={t} className="absolute inset-y-0 w-px bg-card" style={{ left: `${t * 10}%` }} />
                ))}
              </div>
              <p className="mt-1.5 text-meta text-muted-foreground">{d.rationale}</p>
            </li>
          );
        })}
      </ul>
      <SrTable
        caption="Call score by skill, 0 to 10"
        head={["Skill", "Score", "Why"]}
        rows={keys.map((k) => [DIMENSION_LABELS[k], dimensions[k].score, dimensions[k].rationale])}
      />
    </figure>
  );
}

// ---------------------------------------------------------------------------

/** Talk ratio: one bar (customer, then rep) with the recommended rep range marked, and a verdict. */
export function TalkShareBar({ share, showBenchmark = true }: { share: { rep: number; customer: number; other: number }; showBenchmark?: boolean }) {
  const parts = [
    { key: "customer", label: "Customer", value: share.customer, className: "bg-chart-customer" },
    { key: "rep", label: "Rep", value: share.rep, className: "bg-chart-rep" },
    { key: "other", label: "Other", value: share.other, className: "bg-muted-foreground/40" },
  ].filter((p) => p.value > 0);
  const verdict = talkVerdict(share.rep);
  // The customer|rep boundary sits at the customer share; the recommended rep range maps to this band on the bar.
  const bandStart = 100 - REP_TALK_RANGE.max - share.other;
  const bandEnd = 100 - REP_TALK_RANGE.min - share.other;

  return (
    <figure>
      {showBenchmark && (
        <div className="relative mb-1 h-6" aria-hidden="true">
          <div
            className="absolute bottom-0 h-2 rounded-t-[3px] border-x border-t border-foreground/45"
            style={{ left: `${Math.max(0, bandStart)}%`, width: `${bandEnd - bandStart}%` }}
          />
          <span
            className="absolute top-0 -translate-x-1/2 text-caption whitespace-nowrap text-muted-foreground"
            style={{ left: `${Math.max(0, bandStart) + (bandEnd - bandStart) / 2}%` }}
          >
            Ideal split
          </span>
        </div>
      )}
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
        {parts.map((p) => (
          <span key={p.key} className={p.className} style={{ width: `${p.value}%` }} />
        ))}
      </div>
      <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
        {parts.map((p) => (
          <Swatch key={p.key} className={p.className} label={p.label} value={`${Math.round(p.value)}%`} />
        ))}
      </figcaption>
      {showBenchmark && (
        <p className={cn("mt-2 flex items-center gap-1.5 text-meta", verdict.status === "ok" ? "text-success" : "text-warning")}>
          {verdict.status === "ok" ? <CircleCheck className="size-3.5" aria-hidden="true" /> : <TriangleAlert className="size-3.5" aria-hidden="true" />}
          {verdict.label}: rep {REP_TALK_RANGE.min}–{REP_TALK_RANGE.max}%
        </p>
      )}
    </figure>
  );
}

// ---------------------------------------------------------------------------

/** Time by topic: horizontal bars, share of the conversation. */
export function TopicBars({ topics }: { topics: TopicShare[] }) {
  const max = Math.max(...topics.map((t) => t.share), 1);
  return (
    <figure>
      <ul className="space-y-3">
        {topics.map((t) => (
          <li key={t.label} className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)_2.75rem] items-center gap-3">
            <span className="truncate text-body text-foreground" title={t.label}>
              {t.label}
            </span>
            <span className="h-2 rounded-full bg-muted" aria-hidden="true">
              <span className="block h-full rounded-full bg-chart-score" style={{ width: `${(t.share / max) * 100}%` }} />
            </span>
            <span className="text-right text-label text-foreground tabular">{Math.round(t.share)}%</span>
          </li>
        ))}
      </ul>
      <SrTable caption="Share of the conversation by topic" head={["Topic", "Share"]} rows={topics.map((t) => [t.label, `${t.share}%`])} />
    </figure>
  );
}

// ---------------------------------------------------------------------------

/** Thin 0–100 bar for stat tiles. */
export function ScoreBar({ value, className, label }: { value: number; className?: string; label: string }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
      <div className={cn("h-full rounded-full", className ?? "bg-chart-score")} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

/** Score ring for a headline number (deal health). */
export function ScoreRing({ value, size = 64, className }: { value: number; size?: number; className?: string }) {
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className={cn("-rotate-90", className)} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="6" className="stroke-muted" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        strokeWidth="6"
        strokeLinecap="round"
        className="stroke-chart-score"
        strokeDasharray={`${(Math.max(0, Math.min(100, value)) / 100) * c} ${c}`}
      />
    </svg>
  );
}
