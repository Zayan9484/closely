import { Plus } from "lucide-react";

import { SectionHeading } from "@/components/marketing/section-heading";

const faqs = [
  {
    q: "How is CallProof different from a call summary tool?",
    a: "Summaries describe what happened. CallProof focuses on what it means commercially — buying signals, objections, competitor mentions and revenue you might have missed — and backs each finding with the transcript lines it came from.",
  },
  {
    q: "Does the AI ever make things up?",
    a: "CallProof is designed to report only what's supported by the transcript. Direct statements are shown as quotes, and anything the AI infers is clearly labelled as an interpretation so you can judge it for yourself.",
  },
  {
    q: "What can I analyse?",
    a: "Any sales conversation you have as text: discovery calls, demos, negotiations or check-ins. Paste the transcript from your recorder or meeting tool. Audio upload is planned for a future release.",
  },
  {
    q: "Can I try it without using my own calls?",
    a: "Yes. Every account includes synthetic sample conversations so you can see a full report straight away. They're clearly marked as fictional.",
  },
  {
    q: "Who can see my analyses?",
    a: "Each account has its own private analysis history. Your transcripts and reports are only visible to you when you're signed in.",
  },
  {
    q: "What happens when I run out of analyses?",
    a: "You'll see how many analyses you have left on your dashboard. When you reach your monthly limit, you can upgrade or wait for your allowance to reset at the start of your next billing period.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-20 border-t py-24 sm:py-28">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-6 lg:grid-cols-[0.8fr_1.2fr]">
        <SectionHeading
          align="left"
          eyebrow="FAQ"
          title="Questions, answered"
          description="How CallProof works, what it analyses and how your data is handled."
        />
        <div className="divide-y rounded-2xl border bg-card">
          {faqs.map((item) => (
            <details key={item.q} className="group px-5 sm:px-6 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-left text-[0.9375rem] font-medium outline-none focus-visible:text-brand">
                {item.q}
                <Plus
                  className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-45"
                  aria-hidden="true"
                />
              </summary>
              <p className="-mt-1 pb-5 text-sm leading-relaxed text-pretty text-muted-foreground">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
