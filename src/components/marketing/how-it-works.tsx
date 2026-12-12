import { ClipboardPaste, FileSearch, Send } from "lucide-react";

import { SectionHeading } from "@/components/marketing/section-heading";

const steps = [
  {
    icon: ClipboardPaste,
    title: "Paste a transcript",
    body: "Drop in the text from any call recorder, meeting tool or notes. Speaker labels help, but aren't required.",
  },
  {
    icon: FileSearch,
    title: "Get an evidence-backed report",
    body: "Closely identifies signals, objections, competitors and missed revenue, each tied to the turns that support it.",
  },
  {
    icon: Send,
    title: "Act while the deal is warm",
    body: "Use the recommended next steps and a drafted follow-up email that references what the customer actually said.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-t py-20 sm:py-24">
      <div className="mx-auto max-w-[1200px] px-4 lg:px-8">
        <SectionHeading
          eyebrow="How it works"
          title="From transcript to next step"
          description="No integrations to configure. Start with the conversations you already have."
        />
        <ol className="mt-12 grid gap-4 md:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step.title} className="rounded-card border bg-card p-6">
              <div className="flex items-center justify-between">
                <step.icon className="size-5 text-muted-foreground" aria-hidden="true" />
                <span className="text-meta text-muted-foreground tabular">Step {i + 1}</span>
              </div>
              <h3 className="mt-4 text-subheading text-foreground">{step.title}</h3>
              <p className="mt-1 text-body text-pretty text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
