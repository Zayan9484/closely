import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

import meshDark from "../../../public/images/brand-mesh-dark.jpg";

export function FinalCta() {
  return (
    <section className="px-5 pb-24 md:pb-32 lg:px-8">
      <div className="relative mx-auto max-w-[1176px] overflow-hidden rounded-panel bg-ink px-6 py-16 text-center text-ink-foreground md:py-24">
        <Image src={meshDark} alt="" fill placeholder="blur" sizes="(min-width: 1240px) 1176px, 100vw" className="pointer-events-none object-cover" />
        <div className="pointer-events-none absolute inset-0 bg-grid-ink opacity-60 mask-fade-radial" aria-hidden="true" />
        <div className="relative">
          <span className="mx-auto flex size-14 items-center justify-center rounded-card bg-ink-raised text-ink-foreground ring-1 ring-ink-border" aria-hidden="true">
            <LogoMark height={26} />
          </span>
          <h2 className="mx-auto mt-8 max-w-2xl text-headline">Your next deal is already in your last conversation.</h2>
          <p className="mx-auto mt-4 max-w-[52ch] text-lead text-ink-muted">Start with three free analyses. No credit card required.</p>
          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="xl" variant="inverse">
              <Link href="/signup">
                Start free
                <ArrowRight data-icon="inline-end" />
              </Link>
            </Button>
            <Button asChild size="xl" variant="inverse-outline">
              <Link href="/login">Sign in</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
