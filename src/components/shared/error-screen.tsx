"use client";

import Link from "next/link";
import { RotateCcw, TriangleAlert } from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

/** The error's digest (a server-side reference), when there is one. Never the message. */
function digestOf(error: unknown): string | undefined {
  return typeof error === "object" && error !== null && "digest" in error && typeof error.digest === "string"
    ? error.digest
    : undefined;
}

/**
 * Full-page error, in the 404 page's design. Shows only a reference code,
 * never the error message (server errors are already generic in production).
 */
export function ErrorScreen({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = digestOf(error);
  return (
    <main className="relative flex min-h-dvh flex-1 flex-col items-center justify-center overflow-hidden bg-background px-6 text-center">
      <div className="pointer-events-none absolute inset-0 bg-grid mask-fade-radial" aria-hidden="true" />
      <div className="pointer-events-none absolute top-1/4 left-1/2 h-72 w-[600px] -translate-x-1/2 rounded-full bg-destructive/10 blur-[100px]" aria-hidden="true" />
      <div className="relative flex flex-col items-center">
        <Logo size="md" />
        <span className="mt-12 flex size-14 items-center justify-center rounded-card border bg-card text-destructive-text shadow-card" aria-hidden="true">
          <TriangleAlert className="size-6" />
        </span>
        <p className="mt-6 text-eyebrow text-destructive-text">Something went wrong</p>
        <h1 className="mt-3 text-headline text-foreground">This page couldn&apos;t load</h1>
        <p className="mt-3 max-w-sm text-prose text-muted-foreground">
          It&apos;s on our side, not yours. Try again, and if it keeps happening, come back in a few minutes.
        </p>
        {digest && <p className="mt-3 text-mono-meta text-muted-foreground">Reference: {digest}</p>}
        <div className="mt-8 flex flex-col gap-2 sm:flex-row">
          <Button size="lg" onClick={() => retry()}>
            <RotateCcw data-icon="inline-start" />
            Try again
          </Button>
          <Button asChild size="lg" variant="secondary">
            <Link href="/">Back to homepage</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
