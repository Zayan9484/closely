import { SectionHeading } from "@/components/marketing/section-heading";
import { PlanCards } from "@/components/shared/plan-cards";

export function Pricing() {
  return (
    <section id="pricing" className="scroll-mt-20 border-t bg-surface py-24 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <SectionHeading
          eyebrow="Pricing"
          title="Simple plans that scale with your pipeline"
          description="Start free with three analyses a month. Upgrade when CallProof becomes part of how you sell."
        />
        <PlanCards className="mt-14" />
        <p className="mt-8 text-center text-xs text-muted-foreground">
          Prices in USD, billed monthly. One analysis = one conversation transcript.
        </p>
      </div>
    </section>
  );
}
