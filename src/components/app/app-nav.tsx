"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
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
        "group flex h-8.5 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        active
          ? "bg-sidebar-accent text-sidebar-accent-foreground"
          : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
      )}
    >
      <Icon
        className={cn(
          "size-4 shrink-0 transition-colors",
          active ? "text-sidebar-accent-foreground" : "text-sidebar-foreground/55 group-hover:text-sidebar-accent-foreground"
        )}
        aria-hidden="true"
      />
      {item.label}
    </Link>
  );
}

/** Navigation shared by the desktop sidebar and the mobile sheet. */
export function AppNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const onNew = pathname === "/analyses/new";
  return (
    <div className="flex flex-col gap-6">
      <Button asChild size="lg" className={cn("w-full justify-start gap-2", onNew && "ring-3 ring-ring/30")}>
        <Link href="/analyses/new" onClick={onNavigate} aria-current={onNew ? "page" : undefined}>
          <Plus data-icon="inline-start" />
          New analysis
        </Link>
      </Button>
      <nav aria-label="Workspace" className="grid gap-0.5">
        <p className="eyebrow mb-1.5 px-2.5">Workspace</p>
        {primaryNav.map((item) => (
          <NavLink key={item.href} item={item} onNavigate={onNavigate} />
        ))}
      </nav>
      <nav aria-label="Account" className="grid gap-0.5">
        <p className="eyebrow mb-1.5 px-2.5">Account</p>
        {secondaryNav.map((item) => (
          <NavLink key={item.href} item={item} onNavigate={onNavigate} />
        ))}
      </nav>
    </div>
  );
}
