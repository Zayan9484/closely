import { Suspense } from "react";

import { Logo } from "@/components/brand/logo";
import { AppNav } from "@/components/app/app-nav";
import { UsageMeter, UsageMeterSkeleton } from "@/components/app/usage-meter";
import { UserMenu } from "@/components/app/user-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { getUsage, getViewer } from "@/lib/data";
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

export function SidebarAccountSkeleton() {
  return (
    <>
      <UsageMeterSkeleton />
      <div className="flex h-9 items-center gap-2 px-2.5" aria-hidden="true">
        <Skeleton className="size-6 rounded-full" />
        <Skeleton className="h-4 flex-1" />
      </div>
    </>
  );
}

/** Desktop (≥1024px) sidebar: 232px, canvas colour, 1px right border. */
export function AppSidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-58 flex-col border-r bg-background lg:flex">
      <div className="flex h-15 items-center px-5">
        <Logo href="/dashboard" size="sm" />
      </div>
      <div className="flex-1 overflow-y-auto px-2.5 pt-3">
        <AppNav />
      </div>
      <div className="space-y-4 px-2.5 pt-4 pb-3">
        <Suspense fallback={<SidebarAccountSkeleton />}>
          <SidebarAccount />
        </Suspense>
      </div>
    </aside>
  );
}

export { SidebarAccount };
