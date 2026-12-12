import type { Metadata } from "next";
import { Suspense } from "react";

import { AppSidebar, SidebarAccount, SidebarAccountSkeleton } from "@/components/app/app-sidebar";
import { AppTopbar } from "@/components/app/app-topbar";
import { isPreviewMode } from "@/lib/preview";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/** App shell: 232px sidebar ≥1024px; page padding 40px desktop / 20px mobile; content max 1120px. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-1 bg-background">
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col lg:pl-58">
        <AppTopbar
          isPreview={isPreviewMode()}
          accountSlot={
            <Suspense fallback={<SidebarAccountSkeleton />}>
              <SidebarAccount />
            </Suspense>
          }
        />
        <main id="main" className="mx-auto w-full max-w-[1200px] flex-1 px-5 py-8 lg:px-10 lg:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
