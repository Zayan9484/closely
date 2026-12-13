import {
  CreditCard,
  FileText,
  LayoutDashboard,
  PhoneCall,
  Plug,
  Settings,
  SquarePen,
  type LucideIcon,
} from "lucide-react";

export type AppNavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Match nested routes as active (e.g. /analyses/123). */
  matchNested?: boolean;
};

export const primaryNav: AppNavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "New analysis", href: "/analyses/new", icon: SquarePen },
  { label: "Analyses", href: "/analyses", icon: FileText, matchNested: true },
  { label: "Calls", href: "/calls", icon: PhoneCall },
];

export const secondaryNav: AppNavItem[] = [
  { label: "Integrations", href: "/integrations", icon: Plug },
  { label: "Billing", href: "/billing", icon: CreditCard },
  { label: "Settings", href: "/settings", icon: Settings },
];

export function isNavItemActive(item: AppNavItem, pathname: string): boolean {
  if (pathname === item.href) return true;
  if (!item.matchNested) return false;
  // "/analyses/new" is its own nav item.
  if (pathname === "/analyses/new") return false;
  return pathname.startsWith(`${item.href}/`);
}
