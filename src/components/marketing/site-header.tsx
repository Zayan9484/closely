"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, ChevronDown, Menu } from "lucide-react";
import { NavigationMenu } from "radix-ui";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { marketingNav, productMenu, productMenuFeature, solutionsMenu, type MenuLink } from "@/config/site";
import { cn } from "@/lib/utils";

const focusRing =
  "outline-hidden focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";

const topItem = cn(
  "group inline-flex h-9 items-center gap-1 rounded-control px-3 text-button text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground data-[state=open]:bg-accent data-[state=open]:text-foreground",
  focusRing
);

const panel =
  "absolute top-full left-0 z-50 pt-3 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-1 data-[state=closed]:animate-out data-[state=closed]:fade-out-0";

function MenuItemLink({ link }: { link: MenuLink }) {
  return (
    <NavigationMenu.Link asChild>
      <Link
        href={link.href}
        className={cn("group/item flex gap-3 rounded-control p-2.5 transition-colors duration-150 hover:bg-accent", focusRing)}
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-control border bg-card text-brand-text shadow-xs transition-colors group-hover/item:border-brand-muted" aria-hidden="true">
          <link.icon className="size-4.5" />
        </span>
        <span className="min-w-0">
          <span className="block text-subheading text-foreground">{link.label}</span>
          <span className="mt-0.5 block text-meta text-muted-foreground">{link.description}</span>
        </span>
      </Link>
    </NavigationMenu.Link>
  );
}

function DesktopNav() {
  return (
    <NavigationMenu.Root aria-label="Main" className="relative hidden lg:block" delayDuration={60}>
      <NavigationMenu.List className="flex items-center gap-0.5">
        <NavigationMenu.Item className="relative">
          <NavigationMenu.Trigger className={topItem}>
            Product
            <ChevronDown className="size-3.5 transition-transform duration-200 group-data-[state=open]:rotate-180" aria-hidden="true" />
          </NavigationMenu.Trigger>
          <NavigationMenu.Content className={panel}>
            <div className="grid w-[680px] grid-cols-[1fr_1fr_13rem] gap-2 rounded-dialog border bg-popover p-3 shadow-float">
              {productMenu.map((group) => (
                <div key={group.title} className="p-1">
                  <p className="px-2.5 pt-1.5 pb-2 text-eyebrow text-muted-foreground">{group.title}</p>
                  <div className="grid gap-0.5">
                    {group.links.map((link) => (
                      <MenuItemLink key={link.label} link={link} />
                    ))}
                  </div>
                </div>
              ))}
              <NavigationMenu.Link asChild>
                <Link
                  href={productMenuFeature.href}
                  className={cn(
                    "relative flex flex-col justify-end overflow-hidden rounded-card bg-ink p-4 text-ink-foreground",
                    focusRing
                  )}
                >
                  <span className="absolute inset-0 bg-grid-ink mask-fade-b" aria-hidden="true" />
                  <span className="absolute -top-10 -right-10 size-40 rounded-full bg-brand/40 blur-3xl" aria-hidden="true" />
                  <span className="relative flex size-9 items-center justify-center rounded-control bg-ink-raised ring-1 ring-ink-border" aria-hidden="true">
                    <productMenuFeature.icon className="size-4.5 text-brand-text" />
                  </span>
                  <span className="relative mt-10 text-subheading">{productMenuFeature.title}</span>
                  <span className="relative mt-1 text-meta text-ink-muted">{productMenuFeature.description}</span>
                  <span className="relative mt-3 inline-flex items-center gap-1 text-label text-brand-text">
                    Start the tour <ArrowRight className="size-3.5" aria-hidden="true" />
                  </span>
                </Link>
              </NavigationMenu.Link>
            </div>
          </NavigationMenu.Content>
        </NavigationMenu.Item>

        <NavigationMenu.Item className="relative">
          <NavigationMenu.Trigger className={topItem}>
            Solutions
            <ChevronDown className="size-3.5 transition-transform duration-200 group-data-[state=open]:rotate-180" aria-hidden="true" />
          </NavigationMenu.Trigger>
          <NavigationMenu.Content className={panel}>
            <div className="w-[560px] rounded-dialog border bg-popover p-3 shadow-float">
              <p className="px-3.5 pt-2.5 pb-2 text-eyebrow text-muted-foreground">Built for teams that sell expertise</p>
              <div className="grid grid-cols-2 gap-0.5 p-1">
                {solutionsMenu.map((link) => (
                  <MenuItemLink key={link.label} link={link} />
                ))}
              </div>
              <div className="mt-1 flex items-center justify-between rounded-control bg-muted px-3.5 py-3">
                <p className="text-meta text-muted-foreground">Each call is scored against your field&apos;s discovery playbook.</p>
                <NavigationMenu.Link asChild>
                  <Link href="/#solutions" className={cn("shrink-0 rounded-badge text-label text-brand-text hover:underline", focusRing)}>
                    See playbooks
                  </Link>
                </NavigationMenu.Link>
              </div>
            </div>
          </NavigationMenu.Content>
        </NavigationMenu.Item>

        {marketingNav.map((item) => (
          <NavigationMenu.Item key={item.href}>
            <NavigationMenu.Link asChild>
              <Link href={item.href} className={topItem}>
                {item.label}
              </Link>
            </NavigationMenu.Link>
          </NavigationMenu.Item>
        ))}
      </NavigationMenu.List>
    </NavigationMenu.Root>
  );
}

function MobileNav() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="-mr-2 lg:hidden" aria-label="Open menu">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full max-w-sm gap-0 bg-background p-0">
        <SheetHeader className="h-16 justify-center border-b px-5">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">Site navigation</SheetDescription>
          <Logo />
        </SheetHeader>
        <nav aria-label="Mobile" className="flex-1 overflow-y-auto p-3">
          {[...productMenu.map((g) => ({ title: g.title, links: g.links })), { title: "Solutions", links: solutionsMenu }].map((group) => (
            <div key={group.title} className="mb-3">
              <p className="px-3 pt-2 pb-1.5 text-eyebrow text-muted-foreground">{group.title}</p>
              {group.links.map((link) => (
                <SheetClose asChild key={link.label}>
                  <Link
                    href={link.href}
                    className={cn("flex items-center gap-3 rounded-control px-3 py-2 transition-colors hover:bg-accent", focusRing)}
                  >
                    <link.icon className="size-4 text-brand-text" aria-hidden="true" />
                    <span className="text-subheading text-foreground">{link.label}</span>
                  </Link>
                </SheetClose>
              ))}
            </div>
          ))}
          <div className="border-t pt-3">
            {marketingNav.map((item) => (
              <SheetClose asChild key={item.href}>
                <Link
                  href={item.href}
                  className={cn("block rounded-control px-3 py-2.5 text-subheading text-foreground transition-colors hover:bg-accent", focusRing)}
                >
                  {item.label}
                </Link>
              </SheetClose>
            ))}
          </div>
        </nav>
        <div className="grid gap-2 border-t p-4">
          <Button asChild variant="secondary" size="lg">
            <Link href="/login">Sign in</Link>
          </Button>
          <Button asChild size="lg">
            <Link href="/signup">Start free</Link>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full border-b transition-[background-color,border-color,box-shadow] duration-200",
        scrolled ? "border-border bg-background/85 shadow-xs backdrop-blur-xl" : "border-transparent bg-transparent"
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-6 px-5 lg:px-8">
        <div className="flex items-center gap-8">
          <Logo size="lg" />
          <DesktopNav />
        </div>

        <div className="hidden items-center gap-2 lg:flex">
          <Button asChild variant="ghost">
            <Link href="/login">Sign in</Link>
          </Button>
          <Button asChild>
            <Link href="/signup">
              Start free
              <ArrowRight data-icon="inline-end" />
            </Link>
          </Button>
        </div>

        <MobileNav />
      </div>
    </header>
  );
}
