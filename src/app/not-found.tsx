import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="relative isolate flex min-h-dvh flex-1 flex-col items-center justify-center px-6 text-center">
      <div
        aria-hidden="true"
        className="bg-grid absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_50%_50%_at_50%_50%,black,transparent)]"
      />
      <Logo showWordmark={false} />
      <p className="eyebrow mt-8">Error 404</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-[-0.025em] sm:text-4xl">We couldn&apos;t find that page</h1>
      <p className="mt-3 max-w-sm text-sm text-muted-foreground">
        The link may be broken, or the page may have moved. Check the address or head back.
      </p>
      <div className="mt-8 flex gap-2">
        <Button asChild size="lg">
          <Link href="/">Go to homepage</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/dashboard">Open dashboard</Link>
        </Button>
      </div>
    </main>
  );
}
