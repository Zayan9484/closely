import { ClipboardPaste, ScanSearch, Send } from "lucide-react";

import { IconTile } from "@/components/marketing/mock";
import { SectionHeading } from "@/components/marketing/section-heading";

const steps = [
  { icon: ClipboardPaste, title: "Paste a transcript", body: "From any recorder or meeting tool.", tone: "brand" },
  { icon: ScanSearch, title: "AI reads the call", body: "Six agents analyze it in parallel.", tone: "indigo" },
  { icon: Send, title: "Act on the report", body: "Priorities and a follow-up, in under a minute.", tone: "violet" },
] as const;

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 py-24 md:py-28">
      <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
        <SectionHeading eyebrow="How it works" title="Three steps. No setup." />
        <ol className="reveal relative mx-auto mt-14 grid max-w-5xl gap-4 md:grid-cols-3 md:gap-6">
          {/* Moving dashes between the steps hint at the flow. */}
          <span className="animate-dash absolute top-[3.5rem] right-[18%] left-[18%] hidden h-0.5 md:block" aria-hidden="true" />
          {steps.map((step, i) => (
            <li
              key={step.title}
              className="relative flex items-center gap-4 rounded-card border bg-card p-5 shadow-card md:flex-col md:px-6 md:pt-8 md:pb-7 md:text-center"
            >
              <span className="relative">
                <IconTile icon={step.icon} tone={step.tone} size="lg" className="ring-4 ring-card" />
                <span className="absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full bg-ink text-caption text-ink-foreground tabular" aria-hidden="true">
                  {i + 1}
                </span>
              </span>
              <span className="min-w-0">
                <span className="block text-card-title text-foreground md:mt-1">{step.title}</span>
                <span className="mt-1 block text-body text-muted-foreground">{step.body}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
