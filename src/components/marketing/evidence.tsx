import { BadgeCheck, Ban, ScanSearch } from "lucide-react";

import { SectionHeading } from "@/components/marketing/section-heading";
import { FindingCard } from "@/components/report/finding-card";
import { FindingChip } from "@/components/shared/finding-chip";
import { SyntheticBadge } from "@/components/shared/synthetic-badge";

const principles = [
  {
    icon: ScanSearch,
    title: "Every finding cites the transcript",
    body: "Each insight points to the exact turns it came from, so you can check it in seconds instead of taking it on faith.",
  },
  {
    icon: BadgeCheck,
    title: "Facts and interpretations are kept apart",
    body: "What the customer said is marked Stated. What the AI concludes from it is marked Inferred. You always know which is which.",
  },
  {
    icon: Ban,
    title: "Nothing is invented",
    body: "If it wasn't said in the conversation, it isn't in the report. No made-up quotes, budgets or opportunities.",
  },
];

export function Evidence() {
  return (
    <section className="border-t py-16 md:py-24">
      <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-5 lg:grid-cols-2 lg:gap-16 lg:px-10">
        <div>
          <SectionHeading
            align="left"
            eyebrow="Proof, not guesswork"
            title="Insights you can defend in a pipeline review"
            description="Call summaries tell you what happened. Closely tells you where the revenue is, and shows its working."
          />
          <ul className="mt-8 space-y-5">
            {principles.map((p) => (
              <li key={p.title} className="flex gap-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-control border bg-card" aria-hidden="true">
                  <p.icon className="size-4.5 text-foreground" />
                </span>
                <div>
                  <h3 className="text-subheading text-foreground">{p.title}</h3>
                  <p className="mt-1 text-body text-muted-foreground">{p.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3">
          <div className="flex justify-end">
            <SyntheticBadge />
          </div>
          <FindingCard
            className="rounded-card border bg-card p-5"
            tag={<FindingChip category="objection" />}
            basis="stated"
            meta="High confidence"
            title="Pen-test pricing felt high"
            explanation="A previous $40k quote anchors the customer's expectations. Partially addressed by offering to scope first."
            evidence={[
              {
                speaker: "Customer",
                turnId: "T12",
                quote: "Last time we got a quote for a pen test it was forty thousand dollars, which felt high for a startup.",
              },
            ]}
          >
            <p className="mt-3 text-body text-pretty text-foreground">
              <span className="text-label">Suggested response: </span>
              Share a scoped estimate for the web app and API only, before the competing demo on Thursday.
            </p>
          </FindingCard>
        </div>
      </div>
    </section>
  );
}
