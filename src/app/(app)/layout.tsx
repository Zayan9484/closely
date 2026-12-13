import type { Metadata } from "next";
import { Suspense } from "react";

import {
  AppSidebar,
  SidebarAccount,
  SidebarAccountSkeleton,
  AppCommandPalette,
  SidebarExtras,
  SidebarExtrasSkeleton,
  billingNavSlot,
} from "@/components/app/app-sidebar";
import { AppTopbar } from "@/components/app/app-topbar";
import { isPreviewMode } from "@/lib/preview";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/** App shell: 256px sidebar ≥1024px; page padding 40px desktop / 20px mobile; content max 1200px. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-1 bg-background">
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <AppTopbar
          isPreview={isPreviewMode()}
          billingSlot={billingNavSlot()}
          extrasSlot={
            <Suspense fallback={<SidebarExtrasSkeleton />}>
              <SidebarExtras />
            </Suspense>
          }
          accountSlot={
            <Suspense fallback={<SidebarAccountSkeleton />}>
              <SidebarAccount />
            </Suspense>
          }
        />
        <Suspense fallback={null}>
          <AppCommandPalette />
        </Suspense>
        <main id="main" className="mx-auto w-full max-w-[1200px] flex-1 px-5 py-8 lg:px-10 lg:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
