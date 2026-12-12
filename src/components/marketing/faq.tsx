import { Plus } from "lucide-react";

import { SectionHeading } from "@/components/marketing/section-heading";

const faqs = [
  {
    q: "How is CallProof different from a call summary tool?",
    a: "Summaries describe what happened. CallProof focuses on what it means commercially (buying signals, objections, competitor mentions and revenue you might have missed) and backs each finding with the transcript turns it came from.",
  },
  {
    q: "Does the AI ever make things up?",
    a: "CallProof is designed to report only what the transcript supports. Direct statements are marked Stated and quoted; anything the AI infers is marked Inferred so you can judge it for yourself.",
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
    <section id="faq" className="scroll-mt-20 border-t py-20 sm:py-24">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
        <SectionHeading
          align="left"
          eyebrow="FAQ"
          title="Questions, answered"
          description="How CallProof works, what it analyzes and how your data is handled."
        />
        <div className="divide-y rounded-xl border bg-card">
          {faqs.map((item) => (
            <details key={item.q} className="group px-5 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-md py-4 text-left text-body font-semibold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/30">
                {item.q}
                <Plus
                  className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 ease-out group-open:rotate-45"
                  aria-hidden="true"
                />
              </summary>
              <p className="prose-measure pb-4 text-body text-pretty text-muted-foreground">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
