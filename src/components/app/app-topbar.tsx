"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { ChevronRight, Menu, Moon, Plus, Search, Sun } from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { AppNav, type NavTrailing } from "@/components/app/app-nav";
import { openCommandPalette } from "@/components/app/command-palette";
import { PreviewBadge } from "@/components/app/preview-badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

type Crumb = { label: string; href?: string };

function crumbsFor(pathname: string): Crumb[] {
  if (pathname === "/dashboard") return [{ label: "Dashboard" }];
  if (pathname === "/analyses") return [{ label: "Analyses" }];
  if (pathname === "/analyses/new") return [{ label: "Analyses", href: "/analyses" }, { label: "New analysis" }];
  if (pathname.startsWith("/analyses/")) return [{ label: "Analyses", href: "/analyses" }, { label: "Report" }];
  if (pathname === "/billing") return [{ label: "Account" }, { label: "Billing" }];
  if (pathname === "/settings") return [{ label: "Account" }, { label: "Settings" }];
  return [];
}

function Breadcrumbs() {
  const crumbs = crumbsFor(usePathname() ?? "");
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex items-center gap-1.5 text-label">
        <li>
          <Link href="/dashboard" className="rounded-badge text-muted-foreground transition-colors hover:text-foreground">
            Workspace
          </Link>
        </li>
        {crumbs.map((c, i) => (
          <li key={`${c.label}-${i}`} className="flex items-center gap-1.5">
            <ChevronRight className="size-3.5 text-tertiary-foreground" aria-hidden="true" />
            {c.href ? (
              <Link href={c.href} className="rounded-badge text-muted-foreground transition-colors hover:text-foreground">
                {c.label}
              </Link>
            ) : (
              <span className={i === crumbs.length - 1 ? "text-foreground" : "text-muted-foreground"} aria-current={i === crumbs.length - 1 ? "page" : undefined}>
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

const noopSubscribe = () => () => {};

/** Closes the mobile menu whenever the route changes (e.g. a recent-analysis link). */
function CloseOnNavigate({ onChange }: { onChange: () => void }) {
  const pathname = usePathname();
  useEffect(() => {
    onChange();
  }, [pathname, onChange]);
  return null;
}

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const dark = mounted && resolvedTheme === "dark";
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={() => setTheme(dark ? "light" : "dark")}
      className="text-muted-foreground"
    >
      {dark ? <Sun /> : <Moon />}
    </Button>
  );
}

/**
 * Top bar. ≥1024px: breadcrumbs, preview marker, theme toggle and the
 * primary "New analysis" action. Below: logo, preview marker and the menu.
 */
export function AppTopbar({
  isPreview,
  extrasSlot,
  accountSlot,
  navTrailing,
}: {
  isPreview: boolean;
  /** Extras on nav items, e.g. usage on Billing (same as the desktop sidebar). */
  navTrailing?: NavTrailing;
  /** "Next up" and the discovery tip, shown under the navigation in the mobile menu. */
  extrasSlot?: React.ReactNode;
  /** Account row, rendered at the bottom of the sheet. */
  accountSlot: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b bg-background/85 px-5 backdrop-blur-xl lg:h-16 lg:px-10">
      <div className="lg:hidden">
        <Logo href="/dashboard" size="sm" />
      </div>
      <div className="hidden lg:block">
        <Suspense fallback={null}>
          <Breadcrumbs />
        </Suspense>
      </div>

      <div className="flex items-center gap-2">
        {isPreview && <PreviewBadge />}
        <div className="hidden items-center gap-2 lg:flex">
          <ThemeToggle />
          <Button asChild>
            <Link href="/analyses/new">
              <Plus data-icon="inline-start" />
              New analysis
            </Link>
          </Button>
        </div>
        <Button variant="ghost" size="icon-sm" aria-label="Search" onClick={openCommandPalette} className="text-muted-foreground lg:hidden">
          <Search />
        </Button>
        <Suspense fallback={null}>
          <CloseOnNavigate onChange={close} />
        </Suspense>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Open navigation" className="-mr-1.5 lg:hidden">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 max-w-[85vw] gap-0 bg-card p-0">
            <SheetHeader className="h-14 justify-center border-b px-5">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <SheetDescription className="sr-only">App navigation and account</SheetDescription>
              <Logo href="/dashboard" size="sm" />
            </SheetHeader>
            <div className="flex flex-1 flex-col gap-6 overflow-x-hidden overflow-y-auto px-3 py-5">
              <AppNav onNavigate={close} trailing={navTrailing} />
              {extrasSlot && <div className="mt-auto">{extrasSlot}</div>}
            </div>
            <div className="border-t p-3">{accountSlot}</div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
