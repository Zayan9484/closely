import { SectionHeading } from "@/components/marketing/section-heading";
import { PlanCards } from "@/components/shared/plan-cards";

export function Pricing() {
  return (
    <section id="pricing" className="scroll-mt-20 border-t bg-card py-24 md:py-32">
      <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
        <SectionHeading
          eyebrow="Pricing"
          title="Simple plans that grow with your pipeline"
          description="Start free with three analyses a month. Paid plans are coming soon."
        />
        <PlanCards className="mt-16" />
        <p className="mt-8 text-center text-meta text-muted-foreground">
          Prices in USD. One analysis is one conversation transcript.
        </p>
      </div>
    </section>
  );
}
