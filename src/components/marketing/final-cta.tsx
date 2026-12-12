import Link from "next/link";

import { Button } from "@/components/ui/button";

export function FinalCta() {
  return (
    <section className="border-t px-5 py-16 md:py-24 lg:px-10">
      <div className="mx-auto max-w-[1120px] text-center">
        <h2 className="mx-auto max-w-2xl text-headline text-foreground md:text-headline">
          Your next deal is already in your last conversation.
        </h2>
        <p className="mx-auto mt-3 max-w-[56ch] text-prose text-muted-foreground">
          Start with three free analyses. No credit card required.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/signup">Start free</Link>
          </Button>
          <Button asChild size="lg" variant="secondary">
            <Link href="/login">Sign in</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
