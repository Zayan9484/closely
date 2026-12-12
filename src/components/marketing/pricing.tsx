import { SectionHeading } from "@/components/marketing/section-heading";
import { PlanCards } from "@/components/shared/plan-cards";

export function Pricing() {
  return (
    <section id="pricing" className="scroll-mt-20 border-t py-16 md:py-24">
      <div className="mx-auto max-w-[1200px] px-5 lg:px-10">
        <SectionHeading
          eyebrow="Pricing"
          title="Simple plans that scale with your pipeline"
          description="Start free with three analyses a month. Paid plans are coming soon."
        />
        <PlanCards className="mt-12" />
        <p className="mt-6 text-center text-meta text-muted-foreground">
          Prices in USD. One analysis = one conversation transcript.
        </p>
      </div>
    </section>
  );
}
