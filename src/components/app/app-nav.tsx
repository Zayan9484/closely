"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { isNavItemActive, primaryNav, secondaryNav, type AppNavItem } from "@/config/app-nav";
import { cn } from "@/lib/utils";

function NavLink({
  item,
  pathname,
  onNavigate,
  trailing,
}: {
  item: AppNavItem;
  pathname: string | null;
  onNavigate?: () => void;
  trailing?: React.ReactNode;
}) {
  const active = pathname !== null && isNavItemActive(item, pathname);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex h-9 items-center gap-3 rounded-control px-3 text-label transition-colors duration-150 ease-out outline-hidden focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring",
        active
          ? "bg-brand-subtle text-brand-text ring-1 ring-brand-muted ring-inset"
          : "text-muted-foreground hover:bg-accent hover:text-foreground"
      )}
    >
      <Icon
        className={cn("size-[18px] shrink-0", active ? "text-brand-text" : "text-muted-foreground group-hover:text-foreground")}
        aria-hidden="true"
      />
      {item.label}
      {trailing && <span className="ml-auto flex items-center">{trailing}</span>}
    </Link>
  );
}

function Section({
  label,
  items,
  pathname,
  onNavigate,
  trailing,
}: {
  label: string;
  items: AppNavItem[];
  pathname: string | null;
  onNavigate?: () => void;
  trailing?: Record<string, React.ReactNode>;
}) {
  return (
    <nav aria-label={label}>
      <p className="px-3 pb-2 text-eyebrow text-tertiary-foreground">{label}</p>
      <div className="grid gap-0.5">
        {items.map((item) => (
          <NavLink key={item.href} item={item} pathname={pathname} onNavigate={onNavigate} trailing={trailing?.[item.href]} />
        ))}
      </div>
    </nav>
  );
}

type NavProps = {
  onNavigate?: () => void;
  /** Shown at the right end of the Billing item: this month's usage (see UsageNavBadge). */
  billingSlot?: React.ReactNode;
};

function NavLists({ pathname, onNavigate, billingSlot }: NavProps & { pathname: string | null }) {
  const trailing = { "/billing": billingSlot };
  return (
    <div className="flex flex-col gap-5">
      <Section label="Workspace" items={primaryNav} pathname={pathname} onNavigate={onNavigate} trailing={trailing} />
      <Section label="Account" items={secondaryNav} pathname={pathname} onNavigate={onNavigate} trailing={trailing} />
    </div>
  );
}

function NavWithActiveState(props: NavProps) {
  // usePathname() is request-time data on dynamic routes, hence the Suspense below.
  return <NavLists pathname={usePathname()} {...props} />;
}

/** Navigation shared by the desktop sidebar and the mobile sheet. */
export function AppNav(props: NavProps) {
  return (
    <Suspense fallback={<NavLists pathname={null} {...props} />}>
      <NavWithActiveState {...props} />
    </Suspense>
  );
}
