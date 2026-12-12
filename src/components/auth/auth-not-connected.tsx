import Link from "next/link";
import { ArrowRight, PlugZap } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

/**
 * Shown after a valid submission while Supabase Auth is not yet configured.
 * Replaced by real auth actions in Milestone 2.
 */
export function AuthNotConnected({ action }: { action: string }) {
  return (
    <Alert className="animate-in border-pain/30 bg-pain/[0.06] px-3.5 py-3 fade-in slide-in-from-top-1">
      <PlugZap className="text-pain" />
      <AlertTitle>{action} isn&apos;t available yet</AlertTitle>
      <AlertDescription>
        <p>
          Authentication hasn&apos;t been connected. Your details were checked in the browser only and were not sent
          or stored anywhere.
        </p>
        <Link
          href="/dashboard"
          className="mt-1 inline-flex items-center gap-1 font-medium text-foreground no-underline! hover:underline!"
        >
          Explore the dashboard preview
          <ArrowRight className="size-3.5" />
        </Link>
      </AlertDescription>
    </Alert>
  );
}
