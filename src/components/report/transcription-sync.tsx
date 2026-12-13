"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * While a recording is being transcribed: asks the server every
 * `intervalMs` to check the transcription (it starts the analysis once the
 * transcript is ready), then refreshes the page's data.
 */
export function TranscriptionSync({ analysisId, intervalMs = 5000 }: { analysisId: string; intervalMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    let stopped = false;
    const tick = async () => {
      try {
        await fetch(`/api/analyses/${analysisId}/sync`, { method: "POST", cache: "no-store" });
      } catch {
        // Offline or a transient error: the next tick tries again.
      }
      if (!stopped) router.refresh();
    };
    const id = setInterval(tick, intervalMs);
    void tick();
    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, [analysisId, intervalMs, router]);
  return null;
}
