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

/** 52px top bar below 1024px: logo, preview marker, menu. */
export function AppTopbar({
  isPreview,
  accountSlot,
}: {
  isPreview: boolean;
  /** Usage line + account row, rendered at the bottom of the sheet. */
  accountSlot: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 flex h-13 items-center justify-between gap-3 border-b bg-background px-5 lg:hidden">
      <Logo href="/dashboard" size="sm" />
      <div className="flex items-center gap-2">
        {isPreview && <PreviewBadge />}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Open navigation" className="-mr-1.5">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 max-w-[85vw] gap-0 bg-background p-0">
            <SheetHeader className="h-13 justify-center border-b px-5">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <SheetDescription className="sr-only">App navigation and account</SheetDescription>
              <Logo href="/dashboard" size="sm" />
            </SheetHeader>
            <div className="flex-1 overflow-y-auto px-2.5 pt-3">
              <AppNav onNavigate={() => setOpen(false)} />
            </div>
            <div className="space-y-4 px-2.5 pt-4 pb-3">{accountSlot}</div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
