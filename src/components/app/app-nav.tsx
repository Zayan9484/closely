"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { isNavItemActive, primaryNav, secondaryNav, type AppNavItem } from "@/config/app-nav";
import { cn } from "@/lib/utils";

function NavLink({ item, onNavigate }: { item: AppNavItem; onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = isNavItemActive(item, pathname);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-body font-medium transition-colors duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
        active ? "bg-brand-subtle text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"
      )}
    >
      <Icon className={cn("size-4 shrink-0", active && "text-primary")} aria-hidden="true" />
      {item.label}
    </Link>
  );
}

/** Navigation shared by the desktop sidebar and the mobile sheet. */
export function AppNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Workspace" className="grid gap-0.5">
        {primaryNav.map((item) => (
          <NavLink key={item.href} item={item} onNavigate={onNavigate} />
        ))}
      </nav>
      <nav aria-label="Account" className="grid gap-0.5">
        <p className="mb-1 px-2.5 text-caption text-subtle-foreground">Account</p>
        {secondaryNav.map((item) => (
          <NavLink key={item.href} item={item} onNavigate={onNavigate} />
        ))}
      </nav>
    </div>
  );
}
