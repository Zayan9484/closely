import { SectionHeading } from "@/components/marketing/section-heading";
import { findingCategories } from "@/config/findings";

export function Capabilities() {
  return (
    <section id="product" className="scroll-mt-20 border-t py-16 md:py-24">
      <div className="mx-auto max-w-[1200px] px-5 lg:px-10">
        <SectionHeading
          eyebrow="What you get"
          title="Nine lenses on every conversation"
          description="Paste a transcript and get a structured report: what the buyer actually said, what it means for the deal and what to do next."
        />
        <div className="mt-12 grid gap-px overflow-hidden rounded-card border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {findingCategories.map((c) => (
            <div key={c.id} className="bg-card p-6">
              <h3 className="text-subheading text-foreground">{c.label}</h3>
              <p className="mt-1 text-body text-muted-foreground">{c.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
