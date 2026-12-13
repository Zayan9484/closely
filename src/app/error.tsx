"use client";

import { ErrorScreen } from "@/components/shared/error-screen";

/** Errors on the landing and auth pages. The app shell has its own boundary in (app)/error.tsx. */
export default function RootError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorScreen error={error} retry={retry} />;
}
