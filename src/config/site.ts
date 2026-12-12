import {
  Briefcase,
  ClipboardCheck,
  Cloud,
  Code2,
  GraduationCap,
  Mail,
  Megaphone,
  MessagesSquare,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

export const siteConfig = {
  name: "Closely",
  tagline: "Turn every conversation into an opportunity.",
  description:
    "Turn every conversation into an opportunity. Closely analyzes your sales calls and surfaces buying signals, objections and missed revenue, each backed by quotes from the transcript.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
} as const;

export type MenuLink = { label: string; description: string; href: string; icon: LucideIcon };
export type MenuGroup = { title: string; links: MenuLink[] };

/** Product mega-menu: one entry per feature section on the landing page. */
export const productMenu: MenuGroup[] = [
  {
    title: "Understand",
    links: [
      { label: "Deal insights", description: "Signals, pain points, objections and competitors", href: "/#insights", icon: TrendingUp },
      { label: "Qualification", description: "Deal health, BANT and ranked risks", href: "/#qualification", icon: ClipboardCheck },
    ],
  },
  {
    title: "Improve & act",
    links: [
      { label: "Coaching", description: "Call score across five skills and talk balance", href: "/#coaching", icon: GraduationCap },
      { label: "Follow-up", description: "Deal brief, next steps and a drafted email", href: "/#follow-up", icon: Mail },
    ],
  },
];

/** Solutions menu: the domain playbooks the analysis scores discovery against. */
export const solutionsMenu: MenuLink[] = [
  { label: "IT & cloud services", description: "Migrations, managed services", href: "/#solutions", icon: Cloud },
  { label: "Cybersecurity", description: "Audits, pen tests, compliance", href: "/#solutions", icon: ShieldCheck },
  { label: "Software development", description: "Product builds, team augmentation", href: "/#solutions", icon: Code2 },
  { label: "Marketing agencies", description: "Retainers, campaigns, growth", href: "/#solutions", icon: Megaphone },
  { label: "Consulting", description: "Advisory and implementation", href: "/#solutions", icon: Briefcase },
];

export const marketingNav = [
  { label: "How it works", href: "/#how-it-works" },
  { label: "Pricing", href: "/#pricing" },
  { label: "FAQ", href: "/#faq" },
] as const;

/** Featured card in the Product menu. */
export const productMenuFeature = {
  title: "Take the product tour",
  description: "Follow one discovery call from transcript to follow-up.",
  href: "/#insights",
  icon: Sparkles,
  secondaryIcon: MessagesSquare,
} as const;
