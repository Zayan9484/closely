import type { Metadata } from "next";
import { Suspense } from "react";

import { AppSidebar, SidebarAccount, SidebarAccountSkeleton } from "@/components/app/app-sidebar";
import { AppTopbar } from "@/components/app/app-topbar";
import { isPreviewMode } from "@/lib/preview";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-1 bg-background">
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col lg:pl-60">
        <AppTopbar
          isPreview={isPreviewMode()}
          accountSlot={
            <Suspense fallback={<SidebarAccountSkeleton />}>
              <SidebarAccount />
            </Suspense>
          }
        />
        <main id="main" className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
