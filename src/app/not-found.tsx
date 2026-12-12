import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-1 flex-col items-center justify-center bg-background px-6 text-center">
      <Logo size="md" />
      <p className="mt-10 text-label text-muted-foreground">Error 404</p>
      <h1 className="mt-2 text-page-title text-foreground">We couldn&apos;t find that page</h1>
      <p className="mt-2 max-w-sm text-body text-muted-foreground">
        The link may be broken, or the page may have moved. Check the address or head back.
      </p>
      <div className="mt-8 flex gap-2">
        <Button asChild>
          <Link href="/">Go to homepage</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/dashboard">Open dashboard</Link>
        </Button>
      </div>
    </main>
  );
}
