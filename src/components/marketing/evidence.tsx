import { ArrowRight, BadgeCheck, Ban, Quote, ScanSearch, Sparkles } from "lucide-react";

import { FindingChip } from "@/components/shared/finding-chip";
import { SyntheticBadge } from "@/components/shared/synthetic-badge";
import { SectionHeading } from "@/components/marketing/section-heading";

const principles = [
  {
    icon: ScanSearch,
    title: "Every finding cites the transcript",
    body: "Each insight links to the exact lines it came from, so you can check it in seconds rather than take it on faith.",
  },
  {
    icon: BadgeCheck,
    title: "Facts and interpretations are kept apart",
    body: "What the customer said is labelled as quoted. What the AI concludes from it is labelled as interpretation. You always know which is which.",
  },
  {
    icon: Ban,
    title: "Nothing is invented",
    body: "If it wasn't said in the conversation, it isn't in the report. No made-up quotes, budgets or opportunities.",
  },
];

export function Evidence() {
  return (
    <section className="relative border-t bg-surface py-24 sm:py-28">
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
        <div>
          <SectionHeading
            align="left"
            eyebrow="Proof, not guesswork"
            title="Insights you can defend in a pipeline review"
            description="Generic call summaries tell you what happened. CallProof tells you where the revenue is — and shows its working."
          />
          <ul className="mt-10 space-y-7">
            {principles.map((p) => (
              <li key={p.title} className="flex gap-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-card shadow-soft">
                  <p.icon className="size-4 text-brand" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-[0.9375rem] font-semibold">{p.title}</h3>
                  <p className="mt-1 text-sm text-pretty text-muted-foreground">{p.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Anatomy of a finding */}
        <div className="relative">
          <div className="rounded-2xl border bg-card p-5 shadow-lifted sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <FindingChip category="missed-opportunity" />
              <SyntheticBadge label="Synthetic example" />
            </div>
            <h3 className="mt-4 text-lg leading-snug font-semibold text-pretty">
              Offsite backup and disaster recovery weren&apos;t proposed
            </h3>

            <div className="mt-5 space-y-3">
              <div className="rounded-xl border bg-surface/70 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <Quote className="size-3.5" aria-hidden="true" />
                  What was said
                  <span className="ml-auto font-mono text-[0.625rem] font-normal text-muted-foreground">
                    Quoted · L18
                  </span>
                </p>
                <blockquote className="mt-2.5 text-sm leading-relaxed text-foreground/85">
                  “Our <mark className="mark-evidence text-foreground">insurer asked about offsite backups</mark> in
                  the renewal questionnaire. We said we were working on it.”
                </blockquote>
                <p className="mt-2 text-xs text-muted-foreground">— Marcus, Head of IT, Kestrel Freight</p>
              </div>

              <div className="rounded-xl border border-dashed border-opportunity/30 bg-opportunity/[0.04] p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-opportunity">
                  <Sparkles className="size-3.5" aria-hidden="true" />
                  Why it matters
                  <span className="ml-auto font-mono text-[0.625rem] font-normal text-muted-foreground">
                    AI interpretation
                  </span>
                </p>
                <p className="mt-2.5 text-sm leading-relaxed text-foreground/85">
                  The prospect has an unmet requirement with an external deadline (November renewal). The
                  call moved on without scoping a backup or recovery service.
                </p>
              </div>

              <div className="flex items-start gap-3 rounded-xl bg-primary p-4 text-primary-foreground">
                <ArrowRight className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
                <p className="text-sm leading-relaxed">
                  Add an offsite backup option to the assessment proposal and reference the insurer&apos;s
                  requirement.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
