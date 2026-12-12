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
    <section className="border-t py-20 sm:py-24">
      <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-4 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <div>
          <SectionHeading
            align="left"
            eyebrow="Proof, not guesswork"
            title="Insights you can defend in a pipeline review"
            description="Call summaries tell you what happened. CallProof tells you where the revenue is, and shows its working."
          />
          <ul className="mt-10 space-y-6">
            {principles.map((p) => (
              <li key={p.title} className="flex gap-3">
                <p.icon className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div>
                  <h3 className="text-card-title text-foreground">{p.title}</h3>
                  <p className="mt-1 text-body text-pretty text-muted-foreground">{p.body}</p>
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
            badges={<FindingChip category="objection" />}
            basis="stated"
            meta="High confidence"
            title="Pen-test pricing felt high"
            explanation="A previous $40k quote anchors the customer's expectations. Partially addressed by offering to scope first."
            evidence={[
              {
                speaker: "Customer",
                turnId: "T12",
                quote: "Last time we got a quote for a pen test it was forty thousand dollars, which felt high for a startup.",
                verified: true,
              },
            ]}
          >
            <p className="mt-3 text-body text-pretty text-foreground">
              <span className="font-semibold">Suggested response: </span>
              Share a scoped estimate for the web app and API only, before the competing demo on Thursday.
            </p>
          </FindingCard>
        </div>
      </div>
    </section>
  );
}
