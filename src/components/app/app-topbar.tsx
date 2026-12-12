"use client";

import { useState } from "react";
import { Menu } from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { AppNav } from "@/components/app/app-nav";
import { UserMenu } from "@/components/app/user-menu";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { AccountSummary } from "@/lib/account";

/** Top bar for viewports below `lg`, where the sidebar is hidden. */
export function AppTopbar({
  account,
  creditsSlot,
}: {
  account: AccountSummary;
  creditsSlot: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b bg-background/85 px-4 backdrop-blur-lg sm:px-6 lg:hidden">
      <div className="flex items-center gap-2">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Open navigation" className="-ml-2">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 max-w-[85vw] gap-0 bg-sidebar p-0">
            <SheetHeader className="h-14 justify-center border-b px-5">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <SheetDescription className="sr-only">App navigation and plan usage</SheetDescription>
              <Logo href="/dashboard" />
            </SheetHeader>
            <div className="flex-1 overflow-y-auto p-3 pt-4">
              <AppNav onNavigate={() => setOpen(false)} />
            </div>
            <div className="border-t p-3">{creditsSlot}</div>
          </SheetContent>
        </Sheet>
        <Logo href="/dashboard" />
      </div>
      <UserMenu user={account.user} isPreview={account.isPreview} variant="compact" />
    </header>
  );
}
