import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Sparkles } from "lucide-react";

import { HeroVisual } from "@/components/marketing/hero-visual";
import { Button } from "@/components/ui/button";

import meshDark from "../../../public/images/brand-mesh-dark.jpg";
import meshLight from "../../../public/images/brand-mesh-light.jpg";

const assurances = ["3 free analyses a month", "No credit card"];

export function Hero() {
  return (
    <section className="relative -mt-16 overflow-hidden pt-16">
      {/* Backdrop: grid, fading out, with two soft glows. */}
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className="absolute inset-0 bg-grid mask-fade-radial" />
        <div className="absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-brand/15 blur-[120px]" />
        <div className="absolute top-40 right-[-10%] h-[380px] w-[480px] rounded-full bg-indigo/10 blur-[110px]" />
      </div>

      <div className="mx-auto max-w-[1240px] px-5 pt-14 pb-24 md:pt-20 md:pb-32 lg:px-8">
        <div className="mx-auto flex max-w-4xl animate-in flex-col items-center text-center duration-700 fade-in fill-mode-both slide-in-from-bottom-3">
          <Link
            href="/#follow-up"
            className="group inline-flex items-center gap-2 rounded-full border bg-card/80 py-1 pr-3 pl-1 text-label text-foreground shadow-xs backdrop-blur transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-subtle px-2 py-0.5 text-caption text-brand-text">
              <Sparkles className="size-3" aria-hidden="true" />
              New
            </span>
            AI deal briefs with your top three priorities
            <ArrowRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>

          <h1 className="mt-7 max-w-[18ch] text-display text-foreground">
            Turn every conversation into an <span className="text-gradient-brand">opportunity.</span>
          </h1>
          <p className="mt-6 max-w-[58ch] text-lead text-muted-foreground">
            Paste a sales call. Get what the buyer meant and what to do next, each backed by a quote.
          </p>

          <div className="mt-9 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
            <Button asChild size="xl">
              <Link href="/signup">
                Start free
                <ArrowRight data-icon="inline-end" />
              </Link>
            </Button>
            <Button asChild size="xl" variant="secondary">
              <Link href="/#insights">Take the product tour</Link>
            </Button>
          </div>

          <ul className="mt-7 flex flex-wrap justify-center gap-x-6 gap-y-2">
            {assurances.map((a) => (
              <li key={a} className="inline-flex items-center gap-1.5 text-meta text-muted-foreground">
                <Check className="size-4 text-brand" aria-hidden="true" />
                {a}
              </li>
            ))}
          </ul>
        </div>

        {/* The product view sits on a soft brand-gradient stage. */}
        <div className="relative mx-auto mt-16 max-w-[1180px] animate-in delay-200 duration-1000 fade-in fill-mode-both slide-in-from-bottom-6 md:mt-20">
          <div className="absolute inset-0 overflow-hidden rounded-panel border shadow-card" aria-hidden="true">
            <Image src={meshLight} alt="" fill placeholder="blur" sizes="(min-width: 1280px) 1180px, 100vw" className="object-cover dark:hidden" />
            <Image src={meshDark} alt="" fill placeholder="blur" sizes="(min-width: 1280px) 1180px, 100vw" className="hidden object-cover dark:block" />
          </div>
          <div className="relative p-3 sm:p-8 xl:p-12">
            <HeroVisual />
          </div>
        </div>
      </div>
    </section>
  );
}
