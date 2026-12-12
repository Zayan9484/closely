import { SectionHeading } from "@/components/marketing/section-heading";

const steps = [
  {
    title: "Paste a transcript",
    body: "Drop in the text from any call recorder, meeting tool or notes. Speaker labels help, but aren't required.",
  },
  {
    title: "Get an evidence-backed report",
    body: "Closely identifies signals, objections, competitors and missed revenue, each tied to the turns that support it.",
  },
  {
    title: "Act while the deal is warm",
    body: "Use the recommended next steps and a drafted follow-up email that references what the customer actually said.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-t py-16 md:py-24">
      <div className="mx-auto max-w-[1200px] px-5 lg:px-10">
        <SectionHeading
          eyebrow="How it works"
          title="From transcript to next step"
          description="No integrations to configure. Start with the conversations you already have."
        />
        <ol className="mt-12 grid gap-8 md:grid-cols-3 md:gap-10">
          {steps.map((step, i) => (
            <li key={step.title} className="border-t pt-5">
              <span className="text-mono-meta text-muted-foreground">0{i + 1}</span>
              <h3 className="mt-3 text-subheading text-foreground">{step.title}</h3>
              <p className="mt-1 text-body text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
