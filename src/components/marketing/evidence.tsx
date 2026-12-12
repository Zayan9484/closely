import { BadgeCheck, Link2, LockKeyhole, Scale } from "lucide-react";

import { SectionHeading } from "@/components/marketing/section-heading";
import { getPreviewReport } from "@/lib/data/preview-reports";
import { preprocessTranscript } from "@/lib/ai/preprocess";
import { cn } from "@/lib/utils";

const principles = [
  {
    icon: Link2,
    title: "Every finding cites the transcript",
    body: "Each insight links to the exact turns it came from. Check it in seconds.",
  },
  {
    icon: BadgeCheck,
    title: "Quotes are verified, word for word",
    body: "A quote that can't be found in the transcript is dropped before you see it.",
  },
  {
    icon: Scale,
    title: "Stated and inferred, kept apart",
    body: "What the buyer said is marked Stated. What the AI concludes is marked Inferred.",
  },
  {
    icon: LockKeyhole,
    title: "Private to your account",
    body: "Your transcripts and reports are visible only to you, and never written to logs.",
  },
];

const stats = [
  { value: "12", label: "insight types in every report" },
  { value: "6", label: "AI agents read each call" },
  { value: "<1 min", label: "from transcript to report" },
  { value: "100%", label: "of quotes checked against the transcript" },
];

/** Dark band: Closely's differentiator, quotes you can check. */
export function Evidence() {
  const report = getPreviewReport("cloud-migration-discovery");
  const turns = report ? preprocessTranscript(report.transcript).turns : [];
  const signal = report?.result.buying_signals[0];
  const citedId = signal?.evidence[0]?.turn_id;
  const citedIndex = Math.max(0, turns.findIndex((t) => t.id === citedId));
  const excerpt = turns.slice(Math.max(0, citedIndex - 1), citedIndex + 2);

  return (
    <section className="relative overflow-hidden bg-ink py-24 text-ink-foreground md:py-32">
      <div className="pointer-events-none absolute inset-0 bg-grid-ink mask-fade-radial" aria-hidden="true" />
      <div className="pointer-events-none absolute -top-32 -left-32 size-[480px] rounded-full bg-brand/20 blur-[120px]" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-40 bottom-0 size-[420px] rounded-full bg-indigo/20 blur-[120px]" aria-hidden="true" />

      <div className="relative mx-auto max-w-[1240px] px-5 lg:px-8">
        <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
          <div>
            <SectionHeading
              inverse
              align="left"
              eyebrow="Proof, not guesswork"
              title="Every finding comes with a receipt"
              description="Call summaries tell you what happened. Closely shows you where the revenue is, and exactly where it heard it."
            />
            <ul className="mt-10 grid gap-6 sm:grid-cols-2">
              {principles.map((p) => (
                <li key={p.title}>
                  <span className="flex size-10 items-center justify-center rounded-control bg-ink-raised text-brand-text ring-1 ring-ink-border" aria-hidden="true">
                    <p.icon className="size-5" />
                  </span>
                  <h3 className="mt-4 text-heading text-ink-foreground">{p.title}</h3>
                  <p className="mt-1.5 text-body text-ink-muted">{p.body}</p>
                </li>
              ))}
            </ul>
          </div>

          {signal && excerpt.length > 0 && (
            <div className="relative">
              <div className="rounded-panel border border-ink-border bg-ink-raised/80 p-2 shadow-float backdrop-blur">
                <div className="flex items-center justify-between px-3 py-2.5">
                  <p className="text-label text-ink-foreground">Transcript</p>
                  <p className="text-caption text-ink-muted">Fictional example</p>
                </div>
                <div className="space-y-1 rounded-card bg-ink p-3">
                  {excerpt.map((t) => {
                    const cited = t.id === citedId;
                    return (
                      <div
                        key={t.id}
                        className={cn(
                          "rounded-control px-3.5 py-3 transition-colors",
                          cited ? "bg-brand/15 ring-1 ring-brand/50" : "opacity-70"
                        )}
                      >
                        <p className="flex items-center gap-2 text-caption">
                          <span className="text-mono-meta text-ink-muted">{t.id}</span>
                          <span className="text-ink-foreground">{t.speaker ?? "Speaker"}</span>
                        </p>
                        <p className="mt-1 text-body text-ink-foreground/90">{t.text}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="relative z-10 -mt-6 ml-auto w-[88%] rounded-card border bg-card p-4 text-foreground shadow-float">
                <div className="flex items-center gap-2 text-caption">
                  <span className="rounded-full bg-success-subtle px-2 py-0.5 text-success">Buying signal</span>
                  <span className="text-muted-foreground">Stated · cites {citedId}</span>
                  <BadgeCheck className="ml-auto size-4 text-brand" aria-label="Quote verified" />
                </div>
                <p className="mt-2 text-subheading">{signal.title}</p>
              </div>
            </div>
          )}
        </div>

        <dl className="mt-20 grid grid-cols-2 gap-px overflow-hidden rounded-card border border-ink-border bg-ink-border lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="bg-ink px-6 py-7">
              <dt className="sr-only">{s.label}</dt>
              <dd>
                <span className="block text-metric-xl text-ink-foreground">{s.value}</span>
                <span className="mt-3 block text-body text-ink-muted">{s.label}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
