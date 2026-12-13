"use client";

import { ErrorScreen } from "@/components/shared/error-screen";

import "./globals.css";

/**
 * Last-resort error page, used when the root layout itself fails. It renders
 * its own document, so it brings the global styles and follows the OS colour
 * scheme (the app's theme toggle can't reach it). Fonts fall back to the
 * system stack.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body className="bg-background text-foreground antialiased">
        <title>Something went wrong · Closely</title>
        <ErrorScreen error={error} retry={retry} />
      </body>
    </html>
  );
}
