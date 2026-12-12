import { FindingIcon } from "@/components/shared/finding-chip";
import { SectionHeading } from "@/components/marketing/section-heading";
import { findingCategories } from "@/config/findings";

export function Capabilities() {
  return (
    <section id="product" className="scroll-mt-20 border-t py-24 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <SectionHeading
          eyebrow="What you get"
          title="Nine lenses on every conversation"
          description="Paste a transcript and get a structured report that shows what the buyer actually said, what it means for the deal and what to do next."
        />

        <div className="mt-14 grid overflow-hidden rounded-2xl border bg-border sm:grid-cols-2 lg:grid-cols-3 [&>*]:bg-card gap-px">
          {findingCategories.map((c) => (
            <div key={c.id} className="group p-6 transition-colors hover:bg-surface sm:p-7">
              <FindingIcon category={c.id} size="lg" />
              <h3 className="mt-5 text-[0.9375rem] font-semibold">{c.label}</h3>
              <p className="mt-1.5 text-sm text-pretty text-muted-foreground">{c.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
