import Link from "next/link";
import { ArrowUpRight, Clock } from "lucide-react";

import { SyntheticBadge } from "@/components/shared/synthetic-badge";
import type { SampleConversation } from "@/lib/samples";

export function SampleCard({ sample }: { sample: SampleConversation }) {
  return (
    <Link
      href={`/analyses/new?sample=${sample.id}`}
      className="group flex flex-col rounded-xl border bg-card p-4 shadow-soft transition-all outline-none hover:-translate-y-0.5 hover:shadow-lifted focus-visible:ring-3 focus-visible:ring-ring/50 sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">{sample.industry}</span>
        <SyntheticBadge />
      </div>
      <h3 className="mt-3 text-[0.9375rem] leading-snug font-semibold">{sample.title}</h3>
      <p className="mt-1.5 line-clamp-2 text-sm text-pretty text-muted-foreground">{sample.scenario}</p>
      <div className="mt-auto flex items-center justify-between pt-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Clock className="size-3.5" aria-hidden="true" />
          {sample.durationMinutes} min · {sample.prospect.company}
        </span>
        <span className="inline-flex items-center gap-0.5 font-medium text-foreground opacity-70 transition-opacity group-hover:opacity-100">
          Use sample
          <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </span>
      </div>
    </Link>
  );
}
