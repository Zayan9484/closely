import Link from "next/link";

import { Button } from "@/components/ui/button";

export function FinalCta() {
  return (
    <section className="px-4 pb-20 sm:pb-24 lg:px-8">
      <div className="mx-auto max-w-[1200px] rounded-xl border bg-card px-6 py-14 text-center sm:px-12">
        <h2 className="mx-auto max-w-2xl text-landing-h2-sm text-foreground md:text-landing-h2">
          Your next deal is already in your last conversation.
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-body-lg text-pretty text-muted-foreground">
          Start with three free analyses. No credit card required.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/signup">Start free</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/login">Sign in</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
