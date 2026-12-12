import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";

export function FinalCta() {
  return (
    <section className="px-5 pb-24 sm:px-6 sm:pb-28">
      <div className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-3xl bg-primary px-6 py-16 text-center text-primary-foreground sm:px-12 sm:py-20">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 opacity-[0.15] [background-image:linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] [background-size:44px_44px] [mask-image:radial-gradient(ellipse_60%_80%_at_50%_100%,black,transparent)]"
        />
        <div
          aria-hidden="true"
          className="absolute bottom-[-10rem] left-1/2 -z-10 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-brand/30 blur-3xl"
        />
        <h2 className="mx-auto max-w-2xl text-3xl leading-tight font-semibold tracking-[-0.025em] sm:text-[2.75rem]">
          Your next deal is already in your last conversation.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-base text-pretty text-primary-foreground/70">
          Find it in minutes. Start with three free analyses — no credit card required.
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button
            asChild
            size="lg"
            className="h-11 w-full bg-primary-foreground px-5 text-[0.9375rem] text-primary hover:bg-primary-foreground/90 sm:w-auto"
          >
            <Link href="/signup">
              Get started free
              <ArrowRight data-icon="inline-end" />
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="ghost"
            className="h-11 w-full px-5 text-[0.9375rem] text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground sm:w-auto"
          >
            <Link href="/login">I already have an account</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
