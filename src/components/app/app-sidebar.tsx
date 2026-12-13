import { Suspense } from "react";

import { Logo } from "@/components/brand/logo";
import { AppNav } from "@/components/app/app-nav";
import { shouldNudgeUpgrade, UsageNavBadge } from "@/components/app/usage-meter";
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
  const viewer = await getViewer();
  return <UserMenu viewer={viewer} isPreview={isPreviewMode()} />;
}

/** This month's usage on the Billing nav item (replaces the old usage card, which made the sidebar scroll). */
async function BillingUsage() {
  const usage = await getUsage();
  return <UsageNavBadge usage={usage} showUpgrade={shouldNudgeUpgrade(usage, isBillingConfigured())} />;
}

/**
 * The Billing item's usage badge. A function, so the desktop sidebar and the
 * mobile sheet each get their own element.
 */
export function billingNavSlot() {
  return (
    <Suspense fallback={null}>
      <BillingUsage />
    </Suspense>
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
    <div className="flex h-9 items-center gap-2 px-2.5" aria-hidden="true">
      <Skeleton className="size-6 rounded-full" />
      <Skeleton className="h-4 flex-1" />
    </div>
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
        <AppNav billingSlot={billingNavSlot()} />
        <div className="mt-auto">
          <Suspense fallback={<SidebarExtrasSkeleton />}>
            <SidebarExtras />
          </Suspense>
        </div>
      </div>
      <div className="border-t p-3">
        <Suspense fallback={<SidebarAccountSkeleton />}>
          <SidebarAccount />
        </Suspense>
      </div>
    </aside>
  );
}

export { SidebarAccount };
