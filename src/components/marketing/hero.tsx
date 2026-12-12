import Link from "next/link";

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
    <section className="mx-auto max-w-[1200px] px-5 pt-16 pb-16 md:pt-24 md:pb-24 lg:px-10">
      <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
        <h1 className="max-w-[20ch] text-display text-foreground">
          Turn every conversation into an opportunity.
        </h1>
        <p className="mt-5 max-w-[56ch] text-prose text-muted-foreground">
          Closely reads your sales call transcripts, scores the call, tracks the customer&apos;s sentiment and pinpoints
          buying signals, objections and deal risks, with the exact quote behind every finding.
        </p>
        <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
          <Button asChild size="lg">
            <Link href="/signup">Start free</Link>
          </Button>
          <Button asChild size="lg" variant="secondary">
            <Link href="/#how-it-works">See how it works</Link>
          </Button>
        </div>
        <p className="mt-4 text-meta text-muted-foreground">3 free analyses every month · No credit card required</p>
      </div>

      <div className="mx-auto mt-14 max-w-4xl md:mt-16">
        <ProductPreview />
      </div>

      <div className="mx-auto mt-12 max-w-4xl text-center">
        <p className="text-caption text-muted-foreground">Built for teams that sell expertise</p>
        <p className="mt-2 text-body text-foreground">{audiences.join(" · ")}</p>
      </div>
    </section>
  );
}
