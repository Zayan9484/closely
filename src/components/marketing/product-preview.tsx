import { FindingCard } from "@/components/report/finding-card";
import { InterestScore } from "@/components/report/interest-score";
import { FindingChip } from "@/components/shared/finding-chip";
import { SyntheticBadge } from "@/components/shared/synthetic-badge";

/**
 * Landing-page product visual, built from the real report components.
 * Quotes and turn numbers come from the fictional "Cloud migration discovery
 * call" sample in `src/lib/samples.ts`.
 */
export function ProductPreview() {
  return (
    <div className="overflow-hidden rounded-card border bg-card text-left">
      <div className="flex flex-col gap-4 border-b p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-subheading text-foreground">Cloud migration discovery call</p>
            <SyntheticBadge />
          </div>
          <p className="mt-0.5 text-meta text-muted-foreground">Kestrel Freight · 24 min · 2 speakers</p>
        </div>
        <InterestScore score={78} className="sm:w-48" />
      </div>

      <div className="grid divide-y md:grid-cols-2 md:divide-x md:divide-y-0">
        <FindingCard
            className="p-5"
          tag={<FindingChip category="buying-signal" />}
          basis="stated"
          title="Hard deadline: hardware support ends in September"
          evidence={[
            {
              speaker: "Customer",
              turnId: "T2",
              quote: "our hardware support contract ends in September. If that box goes down, dispatch stops.",
            },
          ]}
        />
        <FindingCard
            className="p-5"
          tag={<FindingChip category="missed-opportunity" />}
          basis="inferred"
          title="Offsite backup wasn't proposed before the November insurance renewal"
          explanation="The customer named an unmet insurer requirement with a deadline; the call moved on without scoping it."
          evidence={[
            {
              speaker: "Customer",
              turnId: "T18",
              quote: "Our insurer asked about offsite backups in the renewal questionnaire.",
            },
          ]}
        />
      </div>
    </div>
  );
}
