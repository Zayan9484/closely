import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="relative flex min-h-dvh flex-1 flex-col items-center justify-center overflow-hidden bg-background px-6 text-center">
      <div className="pointer-events-none absolute inset-0 bg-grid mask-fade-radial" aria-hidden="true" />
      <div className="pointer-events-none absolute top-1/4 left-1/2 h-72 w-[600px] -translate-x-1/2 rounded-full bg-brand/15 blur-[100px]" aria-hidden="true" />
      <div className="relative flex flex-col items-center">
        <Logo size="md" />
        <span className="mt-12 flex size-14 items-center justify-center rounded-card border bg-card text-brand-text shadow-card" aria-hidden="true">
          <Compass className="size-6" />
        </span>
        <p className="mt-6 text-eyebrow text-brand-text">Error 404</p>
        <h1 className="mt-3 text-headline text-foreground">We couldn&apos;t find that page</h1>
        <p className="mt-3 max-w-sm text-prose text-muted-foreground">
          The link may be broken, or the page may have moved. Check the address or head back.
        </p>
        <div className="mt-8 flex flex-col gap-2 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/">
              <ArrowLeft data-icon="inline-start" />
              Back to homepage
            </Link>
          </Button>
          <Button asChild size="lg" variant="secondary">
            <Link href="/dashboard">Open dashboard</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
