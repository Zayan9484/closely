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
    <section className="mx-auto max-w-[1200px] px-4 pt-16 pb-20 sm:pt-24 lg:px-8">
      <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
        <h1 className="max-w-[22ch] text-display-sm text-foreground md:text-display">
          Turn every conversation into a business opportunity.
        </h1>
        <p className="mt-6 max-w-[60ch] text-body-lg text-pretty text-muted-foreground">
          CallProof reads your sales call transcripts and pinpoints buying signals, objections and missed revenue,
          with the exact quote behind every finding.
        </p>
        <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
          <Button asChild size="lg">
            <Link href="/signup">Start free</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/#how-it-works">See how it works</Link>
          </Button>
        </div>
        <p className="mt-4 text-meta text-muted-foreground">3 free analyses every month · No credit card required</p>
      </div>

      <div className="mx-auto mt-16 max-w-4xl">
        <ProductPreview />
      </div>

      <div className="mx-auto mt-14 max-w-4xl text-center">
        <p className="text-meta text-muted-foreground">Built for teams that sell expertise</p>
        <ul className="mt-3 flex flex-wrap justify-center gap-2">
          {audiences.map((a) => (
            <li key={a} className="rounded-md border bg-card px-2.5 py-1 text-meta text-foreground">
              {a}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
