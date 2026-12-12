import { BadgeCheck, Check, TrendingUp } from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { getPreviewReport } from "@/lib/data/preview-reports";

const points = ["Buying signals, objections and deal risks", "A call score with coaching you can act on", "A deal brief and a drafted follow-up email"];

/** The brand panel beside the auth forms (≥1024px). */
function AuthAside() {
  const signal = getPreviewReport("cloud-migration-discovery")?.result.buying_signals[0];
  const quote = signal?.evidence[0];
  return (
    <aside className="relative hidden overflow-hidden bg-ink text-ink-foreground lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
      <div className="pointer-events-none absolute inset-0 bg-grid-ink mask-fade-radial" aria-hidden="true" />
      <div className="pointer-events-none absolute -top-40 -right-40 size-[560px] rounded-full bg-brand/25 blur-[120px]" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-40 -left-20 size-[420px] rounded-full bg-indigo/20 blur-[120px]" aria-hidden="true" />

      <div className="relative max-w-md">
        <p className="text-eyebrow text-brand-text">Sales call intelligence</p>
        <h2 className="mt-4 text-headline">
          Know what every buyer meant, and what to do next.
        </h2>
        <ul className="mt-8 space-y-3">
          {points.map((p) => (
            <li key={p} className="flex items-center gap-3 text-body text-ink-muted">
              <span className="flex size-5 items-center justify-center rounded-full bg-brand/20 text-brand-text" aria-hidden="true">
                <Check className="size-3" strokeWidth={3} />
              </span>
              {p}
            </li>
          ))}
        </ul>
      </div>

      {signal && quote && (
        <div className="relative mt-12 max-w-md rounded-card border border-ink-border bg-ink-raised/80 p-5 shadow-float backdrop-blur">
          <div className="flex items-center gap-2 text-caption">
            <span className="flex size-6 items-center justify-center rounded-badge bg-success-subtle text-success" aria-hidden="true">
              <TrendingUp className="size-3.5" />
            </span>
            <span className="text-ink-foreground">Buying signal</span>
            <span className="ml-auto inline-flex items-center gap-1 text-ink-muted">
              <BadgeCheck className="size-3.5 text-brand-text" aria-hidden="true" />
              Verified quote · {quote.turn_id}
            </span>
          </div>
          <p className="mt-3 text-subheading">{signal.title}</p>
          <blockquote className="mt-3 rounded-r-control border-l-2 border-brand bg-ink/60 px-3.5 py-2.5 text-body text-ink-foreground/90">
            &ldquo;{quote.quote}&rdquo;
          </blockquote>
          <p className="mt-3 text-caption text-ink-muted">Fictional example</p>
        </div>
      )}
    </aside>
  );
}

/** Split auth layout: form on the left, brand panel on the right from 1024px. */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh flex-1 bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="relative flex flex-col px-5 py-8 sm:px-10">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-grid mask-fade-b opacity-60 lg:hidden" aria-hidden="true" />
        <Logo size="md" className="relative" />
        <main id="main" className="relative mx-auto my-auto w-full max-w-[400px] py-12">
          {children}
        </main>
      </div>
      <AuthAside />
    </div>
  );
}
