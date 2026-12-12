import type { Metadata } from "next";

import { AppSidebar } from "@/components/app/app-sidebar";
import { AppTopbar } from "@/components/app/app-topbar";
import { CreditsMeter } from "@/components/app/credits-meter";
import { PreviewBanner } from "@/components/app/preview-banner";
import { getPreviewAccount } from "@/lib/account";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AppLayout({ children }: LayoutProps<"/">) {
  // Milestone 2: replace with the signed-in user's account loaded from Supabase.
  const account = getPreviewAccount();

  return (
    <div className="flex min-h-dvh flex-1 bg-surface">
      <AppSidebar account={account} />
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <AppTopbar account={account} creditsSlot={<CreditsMeter account={account} />} />
        {account.isPreview && <PreviewBanner />}
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-16 sm:px-6 lg:px-10 lg:pt-10">
          {children}
        </main>
      </div>
    </div>
  );
}
