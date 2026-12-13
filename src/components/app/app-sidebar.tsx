import { Suspense } from "react";

import { Logo } from "@/components/brand/logo";
import { AppNav } from "@/components/app/app-nav";
import { shouldNudgeUpgrade, UsageMeter, UsageMeterSkeleton } from "@/components/app/usage-meter";
import { CommandPalette, SearchButton } from "@/components/app/command-palette";
import { DiscoveryTip } from "@/components/app/discovery-tip";
import { NextUp } from "@/components/app/next-up";
import { UserMenu } from "@/components/app/user-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { getActionPlan, getUsage, getViewer, listAnalyses } from "@/lib/data";
import { sampleConversations } from "@/lib/samples";
import { isBillingConfigured } from "@/lib/billing/server";
import { isPreviewMode } from "@/lib/preview";

async function SidebarAccount() {
  const [usage, viewer] = await Promise.all([getUsage(), getViewer()]);
  return (
    <>
      <UsageMeter usage={usage} showUpgrade={shouldNudgeUpgrade(usage, isBillingConfigured())} />
      <UserMenu viewer={viewer} isPreview={isPreviewMode()} />
    </>
  );
}

/** "Next up" (the latest brief's priorities) and the daily discovery tip, below the navigation. */
export async function SidebarExtras() {
  const plan = await getActionPlan();
  return (
    <div className="space-y-2.5">
      {plan && <NextUp plan={plan} />}
      <DiscoveryTip />
    </div>
  );
}

export function SidebarExtrasSkeleton() {
  return <Skeleton className="h-44 rounded-card" aria-hidden="true" />;
}

/** The Ctrl+K palette, with the latest analyses to search. Rendered once, in the app layout. */
export async function AppCommandPalette() {
  const page = await listAnalyses({ page: 1 });
  return (
    <CommandPalette
      analyses={page.items.map((a) => ({ id: a.id, title: a.title, prospectCompany: a.prospectCompany, status: a.status }))}
      samples={sampleConversations.map((s) => ({ id: s.id, title: s.title, industry: s.industry }))}
    />
  );
}

export function SidebarAccountSkeleton() {
  return (
    <>
      <UsageMeterSkeleton />
      <div className="flex h-12 items-center gap-2.5 px-2" aria-hidden="true">
        <Skeleton className="size-8 rounded-full" />
        <Skeleton className="h-4 flex-1" />
      </div>
    </>
  );
}

/** Desktop (≥1024px) sidebar: 256px, white surface, hairline right border. */
export function AppSidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-card lg:flex">
      <div className="flex h-16 items-center border-b px-5">
        <Logo href="/dashboard" size="md" />
      </div>
      <div className="flex flex-1 flex-col gap-5 overflow-x-hidden overflow-y-auto px-3 py-4 [scrollbar-width:thin]">
        <SearchButton />
        <AppNav />
        <div className="mt-auto">
          <Suspense fallback={<SidebarExtrasSkeleton />}>
            <SidebarExtras />
          </Suspense>
        </div>
      </div>
      <div className="space-y-3 border-t p-3">
        <Suspense fallback={<SidebarAccountSkeleton />}>
          <SidebarAccount />
        </Suspense>
      </div>
    </aside>
  );
}

export { SidebarAccount };
