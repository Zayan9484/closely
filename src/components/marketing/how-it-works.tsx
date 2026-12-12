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
    body: "Three AI analysts read the call in parallel: deal insights, a coaching scorecard, and sentiment, qualification and risks. Every finding is tied to the turns that support it.",
  },
  {
    icon: Send,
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
              <div className="flex items-center justify-between">
                <span className="flex size-9 items-center justify-center rounded-control border bg-card" aria-hidden="true">
                  <step.icon className="size-4.5 text-foreground" />
                </span>
                <span className="text-mono-meta text-muted-foreground">0{i + 1}</span>
              </div>
              <h3 className="mt-4 text-subheading text-foreground">{step.title}</h3>
              <p className="mt-1 text-body text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
