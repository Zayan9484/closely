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
    body: "CallProof identifies signals, objections, competitors and missed revenue, each tied to the lines that support it.",
  },
  {
    icon: Send,
    title: "Act while the deal is warm",
    body: "Use the recommended next steps and a drafted follow-up email that references what the customer actually said.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-t py-24 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <SectionHeading
          eyebrow="How it works"
          title="From transcript to next step"
          description="No integrations to configure. Start with the conversations you already have."
        />

        <ol className="relative mt-14 grid gap-4 md:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step.title} className="relative rounded-2xl border bg-card p-6 shadow-soft sm:p-7">
              <div className="flex items-center justify-between">
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <step.icon className="size-[1.125rem]" aria-hidden="true" />
                </span>
                <span className="font-mono text-xs text-muted-foreground tabular">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>
              <h3 className="mt-6 text-base font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm text-pretty text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
