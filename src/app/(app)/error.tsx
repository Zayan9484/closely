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
    <div className="flex flex-col items-center rounded-card border bg-card shadow-card px-6 py-14 text-center">
      <span className="flex size-14 items-center justify-center rounded-card bg-destructive-subtle text-destructive-text" aria-hidden="true">
        <TriangleAlert className="size-6" />
      </span>
      <h2 className="mt-5 text-card-title text-foreground">Something went wrong</h2>
      <p className="mt-1 max-w-sm text-meta text-muted-foreground">
        This page couldn&apos;t be loaded. Try again, and if the problem continues, come back in a few minutes.
      </p>
      {digest && <p className="mt-3 text-mono-meta text-muted-foreground">Reference: {digest}</p>}
      <Button className="mt-5" onClick={() => retry()}>
        <RotateCcw data-icon="inline-start" />
        Try again
      </Button>
    </div>
  );
}
