"use client";

import { useEffect } from "react";
import { RotateCcw, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Milestone 4: forward to an error-reporting service.
    console.error(error);
  }, [error]);

  const digest =
    typeof error === "object" && error !== null && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : undefined;

  return (
    <div className="flex flex-col items-center rounded-xl border bg-card px-6 py-16 text-center shadow-soft">
      <span className="flex size-12 items-center justify-center rounded-xl bg-destructive/10">
        <TriangleAlert className="size-5 text-destructive" aria-hidden="true" />
      </span>
      <h2 className="mt-5 text-base font-semibold">Something went wrong</h2>
      <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
        This page couldn&apos;t be loaded. Try again, and if the problem continues, come back in a few minutes.
      </p>
      {digest && <p className="mt-3 font-mono text-[0.6875rem] text-muted-foreground">Reference: {digest}</p>}
      <Button size="lg" className="mt-6" onClick={() => retry()}>
        <RotateCcw data-icon="inline-start" />
        Try again
      </Button>
    </div>
  );
}
