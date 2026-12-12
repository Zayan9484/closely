import Link from "next/link";
import { Eye } from "lucide-react";

export function PreviewBanner() {
  return (
    <div className="border-b border-pain/25 bg-pain/[0.07]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-xs sm:px-6 lg:px-10">
        <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
          <Eye className="size-3.5 text-pain" aria-hidden="true" />
          Preview mode
        </span>
        <span className="text-foreground/70">
          You&apos;re not signed in. Accounts, saved analyses and billing aren&apos;t connected yet.
        </span>
        <Link href="/signup" className="font-medium text-foreground underline-offset-4 hover:underline sm:ml-auto">
          Create an account
        </Link>
      </div>
    </div>
  );
}
