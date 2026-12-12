import { ClipboardPaste, ScanSearch, Send } from "lucide-react";

import { IconTile } from "@/components/marketing/mock";
import { SectionHeading } from "@/components/marketing/section-heading";

const steps = [
  {
    icon: ClipboardPaste,
    title: "Paste a transcript",
    body: "From any call recorder, meeting tool or notes. Speaker labels help, but aren't required.",
  },
  {
    icon: ScanSearch,
    title: "Specialist agents read the call",
    body: "Five agents analyze signals, follow-up, coaching, dynamics and your domain in parallel. A lead strategist writes the brief.",
  },
  {
    icon: Send,
    title: "Act on the report",
    body: "Work the top three priorities and send a follow-up that references what the customer actually said.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 py-24 md:py-32">
      <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
        <SectionHeading
          eyebrow="How it works"
          title="From transcript to next step in three moves"
          description="No integrations to set up. Start with the conversations you already have."
        />
        <ol className="relative mt-16 grid gap-6 md:grid-cols-3">
          <span className="absolute top-11 right-[16%] left-[16%] hidden border-t-2 border-dashed border-border-strong md:block" aria-hidden="true" />
          {steps.map((step, i) => (
            <li key={step.title} className="relative flex flex-col items-center rounded-card border bg-card px-6 pt-8 pb-7 text-center shadow-card">
              <span className="absolute -top-3 rounded-full border bg-background px-2.5 py-0.5 text-mono-meta text-muted-foreground">
                Step {i + 1}
              </span>
              <IconTile icon={step.icon} size="lg" className="ring-4 ring-background" />
              <h3 className="mt-5 text-card-title text-foreground">{step.title}</h3>
              <p className="mt-2 text-body text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
