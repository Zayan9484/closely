import { Suspense } from "react";

import { Logo } from "@/components/brand/logo";
import { AppNav } from "@/components/app/app-nav";
import { UsageMeter, UsageMeterSkeleton } from "@/components/app/usage-meter";
import { UserMenu } from "@/components/app/user-menu";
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
      <div className="flex items-center gap-2.5 p-1.5" aria-hidden="true">
        <div className="size-8 animate-pulse rounded-control bg-muted" />
        <div className="h-4 flex-1 animate-pulse rounded bg-muted" />
      </div>
    </>
  );
}

/** Desktop (≥1024px) sidebar: 240px, canvas colour, right border. */
export function AppSidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r bg-background lg:flex">
      <div className="flex h-16 items-center px-5">
        <Logo href="/dashboard" />
      </div>
      <div className="flex-1 overflow-y-auto px-3 pt-2">
        <AppNav />
      </div>
      <div className="space-y-4 border-t p-3 pt-4">
        <Suspense fallback={<SidebarAccountSkeleton />}>
          <SidebarAccount />
        </Suspense>
      </div>
    </aside>
  );
}

export { SidebarAccount };
