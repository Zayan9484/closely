import { Quote, Sparkles } from "lucide-react";

import { FindingChip } from "@/components/shared/finding-chip";
import { SyntheticBadge } from "@/components/shared/synthetic-badge";
import type { FindingCategoryId } from "@/config/findings";
import { cn } from "@/lib/utils";

/**
 * Static, illustrative product preview for the marketing page.
 * Excerpts and line numbers come from the synthetic "Cloud migration
 * discovery call" sample in `src/lib/samples.ts`.
 */

type Line = {
  n: number;
  speaker: "seller" | "prospect";
  name: string;
  before?: string;
  mark?: string;
  ref?: number;
  after?: string;
};

const lines: Line[] = [
  {
    n: 2,
    speaker: "prospect",
    name: "Marcus",
    before: "The main host is five years old and our ",
    mark: "hardware support contract ends in September",
    ref: 1,
    after: ". If that box goes down, dispatch stops.",
  },
  {
    n: 4,
    speaker: "prospect",
    name: "Marcus",
    before: "The last one took our routing system ",
    mark: "offline for about six hours",
    ref: 2,
    after: " on a Monday.",
  },
  {
    n: 12,
    speaker: "prospect",
    name: "Marcus",
    before: "We also spoke to ",
    mark: "Stratus Networks",
    ref: 3,
    after: " last week. Their quote was lower, but they wanted a three-year commitment up front.",
  },
  {
    n: 18,
    speaker: "prospect",
    name: "Marcus",
    before: "Our ",
    mark: "insurer asked about offsite backups",
    ref: 4,
    after: " in the renewal questionnaire.",
  },
  {
    n: 23,
    speaker: "seller",
    name: "Priya",
    before:
      "Next step on my side would be a technical assessment of the fourteen VMs.",
  },
];

type Finding = {
  category: FindingCategoryId;
  title: string;
  ref: number;
  line: number;
  basis: "quoted" | "inferred";
};

const findings: Finding[] = [
  {
    category: "buying-signal",
    title: "Hard deadline: hardware support ends in September",
    ref: 1,
    line: 2,
    basis: "quoted",
  },
  {
    category: "pain-point",
    title: "Six-hour outage stopped dispatch routing",
    ref: 2,
    line: 4,
    basis: "quoted",
  },
  {
    category: "competitor",
    title: "Stratus Networks — lower quote, 3-year lock-in",
    ref: 3,
    line: 12,
    basis: "quoted",
  },
  {
    category: "missed-opportunity",
    title: "Offsite backup & DR not proposed before November insurance renewal",
    ref: 4,
    line: 18,
    basis: "inferred",
  },
];

function RefMarker({ n, className }: { n: number; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex size-4 items-center justify-center rounded-[4px] bg-foreground/85 align-[0.1em] font-mono text-[0.5625rem] font-semibold text-background",
        className
      )}
    >
      {n}
    </span>
  );
}

export function ProductPreview({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border bg-card text-left shadow-float ring-1 ring-foreground/[0.03]",
        className
      )}
    >
      {/* Report header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-surface/60 px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex gap-1.5" aria-hidden="true">
            <span className="size-2.5 rounded-full bg-foreground/10" />
            <span className="size-2.5 rounded-full bg-foreground/10" />
            <span className="size-2.5 rounded-full bg-foreground/10" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">Kestrel Freight · Cloud migration discovery</p>
            <p className="text-xs text-muted-foreground">24 min · 2 speakers · Altitude Cloud Partners</p>
          </div>
        </div>
        <SyntheticBadge label="Synthetic example" />
      </div>

      <div className="grid md:grid-cols-[1.08fr_1fr]">
        {/* Transcript */}
        <div className="hidden flex-col border-r md:flex">
          <div className="flex items-center justify-between px-5 pt-4 pb-2">
            <p className="eyebrow">Transcript excerpts</p>
            <p className="font-mono text-[0.625rem] text-muted-foreground">5 of 26 lines</p>
          </div>
          <ol className="space-y-0.5 px-2 pb-4">
            {lines.map((line) => (
              <li
                key={line.n}
                className="grid grid-cols-[2rem_1fr] gap-1 rounded-lg px-3 py-2.5 text-[0.8125rem] leading-relaxed"
              >
                <span className="pt-px font-mono text-[0.6875rem] text-muted-foreground/70 tabular">
                  L{String(line.n).padStart(2, "0")}
                </span>
                <p className="text-foreground/80">
                  <span
                    className={cn(
                      "mr-1.5 font-medium",
                      line.speaker === "prospect" ? "text-foreground" : "text-brand"
                    )}
                  >
                    {line.name}
                  </span>
                  {line.before}
                  {line.mark && (
                    <>
                      <mark className="mark-evidence text-foreground">{line.mark}</mark>{" "}
                      <RefMarker n={line.ref!} />
                    </>
                  )}
                  {line.after}
                </p>
              </li>
            ))}
          </ol>
          <div className="mt-auto flex items-center gap-2 border-t border-dashed px-5 py-3 text-[0.6875rem] text-muted-foreground">
            <mark className="mark-evidence text-foreground">Highlighted</mark>
            <span>text is the exact wording each finding cites.</span>
          </div>
        </div>

        {/* Findings */}
        <div className="bg-surface/30">
          <div className="grid grid-cols-3 divide-x border-b">
            <div className="px-4 py-3.5 sm:px-5">
              <p className="eyebrow">Interest</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                High
                <span className="flex gap-0.5" aria-hidden="true">
                  <span className="h-2.5 w-1 rounded-full bg-buying" />
                  <span className="h-2.5 w-1 rounded-full bg-buying" />
                  <span className="h-2.5 w-1 rounded-full bg-buying" />
                  <span className="h-2.5 w-1 rounded-full bg-foreground/15" />
                </span>
              </p>
            </div>
            <div className="px-4 py-3.5 sm:px-5">
              <p className="eyebrow">Signals</p>
              <p className="mt-1 text-sm font-semibold tabular">4 found</p>
            </div>
            <div className="px-4 py-3.5 sm:px-5">
              <p className="eyebrow">Evidence</p>
              <p className="mt-1 text-sm font-semibold tabular">100% cited</p>
            </div>
          </div>

          <ul className="space-y-2 p-3 sm:p-4">
            {findings.map((f) => (
              <li
                key={f.ref}
                className="rounded-xl border bg-card p-3.5 shadow-soft"
              >
                <div className="flex items-center justify-between gap-2">
                  <FindingChip category={f.category} />
                  {f.basis === "quoted" ? (
                    <span className="inline-flex items-center gap-1 text-[0.6875rem] font-medium text-muted-foreground">
                      <Quote className="size-3" aria-hidden="true" />
                      Quoted
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[0.6875rem] font-medium text-opportunity">
                      <Sparkles className="size-3" aria-hidden="true" />
                      AI interpretation
                    </span>
                  )}
                </div>
                <p className="mt-2 text-[0.8125rem] leading-snug font-medium text-pretty">{f.title}</p>
                <p className="mt-1.5 flex items-center gap-1.5 font-mono text-[0.625rem] text-muted-foreground">
                  <RefMarker n={f.ref} className="size-3.5 text-[0.5rem]" />
                  Evidence · L{String(f.line).padStart(2, "0")}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
