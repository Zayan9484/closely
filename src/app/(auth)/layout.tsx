import Link from "next/link";
import { ArrowLeft, Check, Quote } from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { FindingChip } from "@/components/shared/finding-chip";
import { SyntheticBadge } from "@/components/shared/synthetic-badge";

const benefits = [
  "3 free analyses every month",
  "Every finding linked to the transcript",
  "Private analysis history for your account",
];

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh flex-1 lg:grid-cols-[1fr_1.05fr]">
      {/* Form column */}
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Logo />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to site
          </Link>
        </div>
        <main className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-sm animate-in fade-in slide-in-from-bottom-2 duration-500">
            {children}
          </div>
        </main>
        <p className="hidden text-xs text-muted-foreground lg:block">
          Example conversations shown on this page are synthetic.
        </p>
      </div>

      {/* Brand column */}
      <aside className="relative isolate hidden overflow-hidden bg-primary text-primary-foreground lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 opacity-[0.12] [background-image:linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] [background-size:44px_44px] [mask-image:radial-gradient(ellipse_80%_70%_at_70%_40%,black,transparent)]"
        />
        <div
          aria-hidden="true"
          className="absolute top-1/3 -right-24 -z-10 h-96 w-96 rounded-full bg-brand/25 blur-3xl"
        />

        <div>
          <p className="eyebrow text-primary-foreground/60">Evidence-backed sales intelligence</p>
          <h2 className="mt-4 max-w-md text-3xl leading-tight font-semibold tracking-[-0.025em] xl:text-[2.5rem]">
            Know why a deal is moving — and what was said that proves it.
          </h2>
        </div>

        {/* Illustrative findings */}
        <div className="relative my-12 max-w-md space-y-3 text-foreground" aria-label="Illustrative example">
          <div className="rounded-xl bg-card p-4 shadow-float">
            <div className="flex items-center justify-between gap-2">
              <FindingChip category="buying-signal" />
              <span className="font-mono text-[0.625rem] text-muted-foreground">Quoted · L18</span>
            </div>
            <p className="mt-2.5 flex gap-2 text-sm leading-relaxed text-foreground/85">
              <Quote className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span>
                One of them, a bank, wants to{" "}
                <mark className="mark-evidence text-foreground">start procurement in Q2</mark>.
              </span>
            </p>
          </div>
          <div className="ml-8 rounded-xl bg-card p-4 shadow-float">
            <div className="flex items-center justify-between gap-2">
              <FindingChip category="objection" />
              <span className="font-mono text-[0.625rem] text-muted-foreground">Quoted · L12</span>
            </div>
            <p className="mt-2.5 flex gap-2 text-sm leading-relaxed text-foreground/85">
              <Quote className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span>
                Last time we got a quote for a pen test it was forty thousand dollars, which{" "}
                <mark className="mark-evidence text-foreground">felt high for a startup</mark>.
              </span>
            </p>
          </div>
          <div className="flex justify-end pr-1">
            <SyntheticBadge
              label="Synthetic example"
              className="border-primary-foreground/25 bg-transparent text-primary-foreground/60"
            />
          </div>
        </div>

        <ul className="space-y-2.5">
          {benefits.map((b) => (
            <li key={b} className="flex items-center gap-2.5 text-sm text-primary-foreground/80">
              <span className="flex size-5 items-center justify-center rounded-full bg-brand/20">
                <Check className="size-3 text-brand" aria-hidden="true" />
              </span>
              {b}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
