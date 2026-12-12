import { Logo } from "@/components/brand/logo";
import { AppNav } from "@/components/app/app-nav";
import { CreditsMeter } from "@/components/app/credits-meter";
import { UserMenu } from "@/components/app/user-menu";
import type { AccountSummary } from "@/lib/account";

export function AppSidebar({ account }: { account: AccountSummary }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
      <div className="flex h-16 items-center px-5">
        <Logo href="/dashboard" />
      </div>
      <div className="flex-1 overflow-y-auto px-3 pt-2">
        <AppNav />
      </div>
      <div className="space-y-3 border-t border-sidebar-border p-3">
        <CreditsMeter account={account} />
        <UserMenu user={account.user} isPreview={account.isPreview} />
      </div>
    </aside>
  );
}
