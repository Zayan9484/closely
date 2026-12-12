"use client";

import { useState } from "react";
import { Menu } from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { AppNav } from "@/components/app/app-nav";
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

/** 56px top bar for viewports below 1024px, where the sidebar is hidden. */
export function AppTopbar({
  isPreview,
  accountSlot,
}: {
  isPreview: boolean;
  /** Usage meter + user menu, rendered at the bottom of the sheet. */
  accountSlot: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b bg-background px-4 lg:hidden">
      <Logo href="/dashboard" />
      <div className="flex items-center gap-1.5">
        {isPreview && <PreviewBadge />}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Open navigation" className="-mr-2">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 max-w-[85vw] gap-0 bg-background p-0">
            <SheetHeader className="h-14 justify-center border-b px-5">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <SheetDescription className="sr-only">App navigation and account</SheetDescription>
              <Logo href="/dashboard" />
            </SheetHeader>
            <div className="flex-1 overflow-y-auto p-3 pt-4">
              <AppNav onNavigate={() => setOpen(false)} />
            </div>
            <div className="space-y-4 border-t p-3 pt-4">{accountSlot}</div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
