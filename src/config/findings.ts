import {
  CircleDollarSign,
  Flame,
  Gauge,
  ListChecks,
  Mail,
  ShieldAlert,
  Swords,
  TrendingUp,
  UserRoundCheck,
  type LucideIcon,
} from "lucide-react";

/**
 * The analysis dimensions CallProof reports on. Colour classes are written
 * out in full so Tailwind can detect them at build time.
 */
export type FindingCategoryId =
  | "buying-signal"
  | "pain-point"
  | "objection"
  | "missed-opportunity"
  | "competitor"
  | "intent"
  | "performance"
  | "next-steps"
  | "follow-up";

export type FindingCategory = {
  id: FindingCategoryId;
  label: string;
  description: string;
  icon: LucideIcon;
  /** Text colour for icons and labels. */
  text: string;
  /** Tinted background + ring for chips and icon tiles. */
  tint: string;
  /** Solid fill for dots and bars. */
  fill: string;
};

export const findingCategories: FindingCategory[] = [
  {
    id: "buying-signal",
    label: "Buying signals",
    description: "Moments where the prospect shows urgency, budget or readiness to move.",
    icon: TrendingUp,
    text: "text-buying",
    tint: "bg-buying/10 ring-buying/20",
    fill: "bg-buying",
  },
  {
    id: "pain-point",
    label: "Pain points",
    description: "Problems the customer describes, with the cost or impact they attach to them.",
    icon: Flame,
    text: "text-pain",
    tint: "bg-pain/10 ring-pain/20",
    fill: "bg-pain",
  },
  {
    id: "objection",
    label: "Objections",
    description: "Concerns about price, timing, risk or fit — and whether they were handled.",
    icon: ShieldAlert,
    text: "text-objection",
    tint: "bg-objection/10 ring-objection/20",
    fill: "bg-objection",
  },
  {
    id: "missed-opportunity",
    label: "Missed opportunities",
    description: "Revenue the conversation pointed to that the seller didn't pursue.",
    icon: CircleDollarSign,
    text: "text-opportunity",
    tint: "bg-opportunity/10 ring-opportunity/20",
    fill: "bg-opportunity",
  },
  {
    id: "competitor",
    label: "Competitor mentions",
    description: "Alternatives the prospect named and how they compare in the buyer's words.",
    icon: Swords,
    text: "text-competitor",
    tint: "bg-competitor/10 ring-competitor/20",
    fill: "bg-competitor",
  },
  {
    id: "intent",
    label: "Intent & interest",
    description: "An overall read on interest level, with the statements that support it.",
    icon: Gauge,
    text: "text-intent",
    tint: "bg-intent/10 ring-intent/20",
    fill: "bg-intent",
  },
  {
    id: "performance",
    label: "Seller performance",
    description: "Discovery depth, listening and question quality, scored against the transcript.",
    icon: UserRoundCheck,
    text: "text-foreground",
    tint: "bg-foreground/5 ring-foreground/10",
    fill: "bg-foreground",
  },
  {
    id: "next-steps",
    label: "Recommended next steps",
    description: "Concrete actions to advance the deal, tied to what was actually agreed.",
    icon: ListChecks,
    text: "text-brand",
    tint: "bg-brand/10 ring-brand/20",
    fill: "bg-brand",
  },
  {
    id: "follow-up",
    label: "Follow-up email",
    description: "A ready-to-edit recap email that references the customer's own words.",
    icon: Mail,
    text: "text-brand",
    tint: "bg-brand/10 ring-brand/20",
    fill: "bg-brand",
  },
];

export function getFindingCategory(id: FindingCategoryId): FindingCategory {
  return findingCategories.find((c) => c.id === id)!;
}
