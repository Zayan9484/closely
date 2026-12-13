import { Suspense } from "react";

import { Logo } from "@/components/brand/logo";
import { AppNav } from "@/components/app/app-nav";
import { UsageMeter, UsageMeterSkeleton } from "@/components/app/usage-meter";
import { SidebarRecent } from "@/components/app/sidebar-recent";
import { UserMenu } from "@/components/app/user-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { getUsage, getViewer, listAnalyses } from "@/lib/data";
import { sampleConversations } from "@/lib/samples";
import { isPreviewMode } from "@/lib/preview";

async function SidebarAccount() {
  const [usage, viewer] = await Promise.all([getUsage(), getViewer()]);
  return (
    <>
      <UsageMeter usage={usage} />
      <UserMenu viewer={viewer} isPreview={isPreviewMode()} />
    </>
  );
}

/** Recent analyses (or sample transcripts for a new account), below the main navigation. */
export async function SidebarRecentSection() {
  const page = await listAnalyses({ page: 1 });
  const samples = sampleConversations.map((s) => ({ id: s.id, title: s.title, industry: s.industry }));
  return <SidebarRecent items={page.items.slice(0, 5)} total={page.total} samples={samples} />;
}

export function SidebarRecentSkeleton() {
  return (
    <div className="space-y-1.5 px-3" aria-hidden="true">
      <Skeleton className="mb-3 h-4 w-16" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex h-9 items-center gap-2.5">
          <Skeleton className="size-6" />
          <Skeleton className="h-4 flex-1" />
        </div>
      ))}
    </div>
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
      <div className="flex flex-1 flex-col gap-6 overflow-x-hidden overflow-y-auto px-3 py-6">
        <AppNav />
        <div className="border-t pt-6">
          <Suspense fallback={<SidebarRecentSkeleton />}>
            <SidebarRecentSection />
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
