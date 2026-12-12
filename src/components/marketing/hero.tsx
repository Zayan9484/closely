import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { ProductPreview } from "@/components/marketing/product-preview";
import { Button } from "@/components/ui/button";

const audiences = [
  "B2B sales teams",
  "IT & cloud providers",
  "Software agencies",
  "Cybersecurity firms",
  "Marketing agencies",
  "Consultants",
];

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden">
      {/* Backdrop */}
      <div
        aria-hidden="true"
        className="bg-grid absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black_30%,transparent_75%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-[-12rem] -z-10 mx-auto h-[28rem] max-w-3xl rounded-full bg-brand/10 blur-3xl"
      />

      <div className="mx-auto max-w-6xl px-5 pt-16 pb-20 sm:px-6 sm:pt-24 md:pb-28">
        <div className="mx-auto max-w-3xl text-center">
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-700">
            <span className="inline-flex items-center gap-2 rounded-full border bg-card/80 px-3 py-1 text-xs font-medium text-foreground/80 shadow-soft">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-60" />
                <span className="relative inline-flex size-1.5 rounded-full bg-brand" />
              </span>
              Sales intelligence, backed by evidence
            </span>
          </div>

          <h1 className="mt-6 text-[2.375rem] leading-[1.05] font-semibold tracking-[-0.035em] animate-in fade-in slide-in-from-bottom-3 duration-700 sm:text-6xl md:text-[4.25rem]">
            Turn every conversation into a{" "}
            <span className="text-brand sm:whitespace-nowrap">business opportunity.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base text-pretty text-muted-foreground animate-in fade-in slide-in-from-bottom-4 duration-700 sm:text-lg">
            CallProof reads your sales call transcripts and pinpoints buying signals, objections and
            missed revenue — with the exact quote behind every finding.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-3 animate-in fade-in slide-in-from-bottom-5 duration-700 sm:flex-row">
            <Button asChild size="lg" className="h-11 w-full px-5 text-[0.9375rem] sm:w-auto">
              <Link href="/signup">
                Analyse your first call free
                <ArrowRight data-icon="inline-end" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-11 w-full px-5 text-[0.9375rem] sm:w-auto">
              <Link href="/#how-it-works">See how it works</Link>
            </Button>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            3 free analyses every month · No credit card required
          </p>
        </div>

        <div className="relative mx-auto mt-16 max-w-5xl animate-in fade-in slide-in-from-bottom-6 duration-1000 sm:mt-20">
          <div
            aria-hidden="true"
            className="absolute -inset-x-6 -inset-y-6 -z-10 rounded-[2rem] bg-gradient-to-b from-foreground/[0.04] to-transparent"
          />
          <ProductPreview />
        </div>

        <div className="mx-auto mt-16 max-w-4xl">
          <p className="text-center text-xs font-medium text-muted-foreground">
            Built for teams that sell expertise
          </p>
          <ul className="mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-2">
            {audiences.map((a) => (
              <li
                key={a}
                className="rounded-full border bg-card px-3 py-1 text-[0.8125rem] text-foreground/75"
              >
                {a}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
