import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { legalLinks } from "@/components/marketing/legal-page";
import { productMenu, siteConfig, solutionsMenu } from "@/config/site";
import { cn } from "@/lib/utils";

const columns = [
  {
    title: "Product",
    links: [...productMenu.flatMap((g) => g.links.map((l) => ({ label: l.label, href: l.href }))), { label: "Pricing", href: "/#pricing" }],
  },
  {
    title: "Solutions",
    links: solutionsMenu.map((l) => ({ label: l.label, href: l.href })),
  },
  {
    title: "Resources",
    links: [
      { label: "How it works", href: "/#how-it-works" },
      { label: "All capabilities", href: "/#capabilities" },
      { label: "FAQ", href: "/#faq" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Sign in", href: "/login" },
      { label: "Create account", href: "/signup" },
      { label: "Reset password", href: "/forgot-password" },
    ],
  },
];

const linkClass =
  "rounded-badge text-body text-muted-foreground transition-colors duration-150 outline-hidden hover:text-foreground focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";

export function SiteFooter() {
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto grid max-w-[1240px] gap-12 px-5 py-16 md:grid-cols-[1.4fr_repeat(4,1fr)] lg:px-8">
        <div className="max-w-xs">
          <Logo size="md" />
          <p className="mt-4 text-body text-muted-foreground">
            Evidence-backed sales call analysis for teams that sell expertise.
          </p>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <h3 className="text-eyebrow text-foreground">{col.title}</h3>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-1 px-5 py-6 text-meta text-muted-foreground sm:flex-row sm:justify-between lg:px-8">
          <p>© {siteConfig.name}. All rights reserved. Example conversations on this site are fictional.</p>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-1">
            {legalLinks.map((link) => (
              <Link key={link.href} href={link.href} className={cn(linkClass, "text-meta")}>
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
