import Link from "next/link";
import { TriangleAlert } from "lucide-react";

export type LegalSection = { heading: string; body: React.ReactNode };

export const LEGAL_LAST_UPDATED = "December 13, 2026";

export const legalLinks = [
  { label: "Terms of service", href: "/terms" },
  { label: "Privacy policy", href: "/privacy" },
  { label: "Refund policy", href: "/refund" },
];

/** Shared layout for /terms, /privacy and /refund: draft notice, title, sections, links to the other pages. */
export function LegalPage({ title, intro, sections }: { title: string; intro: React.ReactNode; sections: LegalSection[] }) {
  return (
    <article className="mx-auto max-w-[760px] px-5 py-16 md:py-24 lg:px-8">
      <div role="note" className="flex items-start gap-3 rounded-card border border-warning/30 bg-warning-subtle px-4 py-3">
        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
        <p className="text-body text-foreground">
          <strong className="font-semibold">Draft — for demonstration; not legal advice.</strong> This page describes how the
          Closely demo works today. It will be reviewed before Closely takes real payments.
        </p>
      </div>

      <p className="mt-12 text-eyebrow text-brand-text">Legal</p>
      <h1 className="mt-3 text-headline text-foreground">{title}</h1>
      <p className="mt-3 text-meta text-muted-foreground">Last updated {LEGAL_LAST_UPDATED}</p>
      <div className="mt-6 text-prose text-muted-foreground">{intro}</div>

      <div className="mt-12 space-y-10">
        {sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-title-sm text-foreground">{section.heading}</h2>
            <div className="mt-3 space-y-3 text-prose text-muted-foreground [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:space-y-1.5">
              {section.body}
            </div>
          </section>
        ))}
      </div>

      <nav aria-label="Legal pages" className="mt-16 flex flex-wrap gap-x-6 gap-y-2 border-t pt-6">
        {legalLinks.map((link) => (
          <Link key={link.href} href={link.href} className="text-label text-brand-text underline-offset-4 hover:underline">
            {link.label}
          </Link>
        ))}
      </nav>
    </article>
  );
}
