import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";

import { SectionHeading } from "@/components/marketing/section-heading";

const faqs = [
  {
    q: "How is this different from a call summary?",
    a: "Summaries say what happened. Closely shows what it means for the deal (signals, objections, missed revenue) and links each finding to the transcript.",
  },
  {
    q: "Does the AI make things up?",
    a: "Every quote is checked against the transcript, and anything the AI infers is labelled Inferred so you can judge it.",
  },
  {
    q: "What can I analyze?",
    a: "Any sales conversation you have as text: discovery calls, demos or negotiations. Fictional samples are included to try first.",
  },
  {
    q: "Who can see my analyses?",
    a: "Only you. Each account's transcripts and reports are private.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-20 py-24 md:py-32">
      <div className="mx-auto grid max-w-[1240px] gap-12 px-5 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20 lg:px-8">
        <div>
          <SectionHeading
            align="left"
            eyebrow="FAQ"
            title="Questions, answered"
          />
          <div className="mt-8 rounded-card border bg-card p-5 shadow-card">
            <p className="text-heading text-foreground">Still have a question?</p>
            <p className="mt-1 text-body text-muted-foreground">Try a fictional sample call. It takes a minute.</p>
            <Link href="/signup" className="mt-3 inline-flex items-center gap-1 rounded-badge text-label text-brand-text hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring">
              Start free <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="space-y-3">
          {faqs.map((item) => (
            <details
              key={item.q}
              className="group rounded-card border bg-card shadow-xs transition-shadow open:shadow-card [&_summary::-webkit-details-marker]:hidden"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-card px-5 py-4 text-left text-heading text-foreground outline-hidden focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring">
                {item.q}
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted transition-colors group-open:bg-brand-subtle" aria-hidden="true">
                  <Plus className="size-4 text-muted-foreground transition-transform duration-200 ease-out group-open:rotate-45 group-open:text-brand-text" />
                </span>
              </summary>
              <p className="prose-measure px-5 pb-5 text-prose text-muted-foreground">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
