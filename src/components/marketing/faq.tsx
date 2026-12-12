import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";

import { SectionHeading } from "@/components/marketing/section-heading";

const faqs = [
  {
    q: "How is Closely different from a call summary tool?",
    a: "Summaries describe what happened. Closely focuses on what it means commercially (buying signals, objections, competitor mentions and revenue you might have missed) and backs each finding with the transcript turns it came from.",
  },
  {
    q: "Does the AI ever make things up?",
    a: "Closely is designed to report only what the transcript supports. Direct statements are marked Stated and quoted; anything the AI infers is marked Inferred so you can judge it for yourself.",
  },
  {
    q: "What can I analyze?",
    a: "Any sales conversation you have as text: discovery calls, demos, negotiations or check-ins. Paste the transcript from your recorder or meeting tool. Audio upload is planned for a future release.",
  },
  {
    q: "Can I try it without using my own calls?",
    a: "Yes. The app includes fictional sample transcripts, clearly marked, so you can see how a report works straight away.",
  },
  {
    q: "Who can see my analyses?",
    a: "Each account has its own private analysis history. Your transcripts and reports are visible only to you when you're signed in.",
  },
  {
    q: "What happens when I run out of analyses?",
    a: "Your dashboard shows how many analyses you have left. When you reach your monthly limit, new analyses pause until your allowance resets at the start of the next month.",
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
            description="How Closely works, what it analyzes and how your data is handled."
          />
          <div className="mt-8 rounded-card border bg-card p-5 shadow-card">
            <p className="text-heading text-foreground">Still have a question?</p>
            <p className="mt-1 text-body text-muted-foreground">Try it on a fictional sample call first. It takes less than a minute.</p>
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
