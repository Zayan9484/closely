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
 * The analysis dimensions CallProof reports on. `tone` maps to a Badge
 * variant: semantic colour is used only where it carries meaning.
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
  tone: "neutral" | "success" | "warning" | "danger";
};

export const findingCategories: FindingCategory[] = [
  {
    id: "buying-signal",
    label: "Buying signals",
    description: "Moments where the prospect shows urgency, budget or readiness to move.",
    icon: TrendingUp,
    tone: "success",
  },
  {
    id: "pain-point",
    label: "Pain points",
    description: "Problems the customer describes, with the cost or impact they attach to them.",
    icon: Flame,
    tone: "neutral",
  },
  {
    id: "objection",
    label: "Objections",
    description: "Concerns about price, timing, risk or fit — and whether they were handled.",
    icon: ShieldAlert,
    tone: "warning",
  },
  {
    id: "missed-opportunity",
    label: "Missed opportunities",
    description: "Revenue the conversation pointed to that the seller didn't pursue.",
    icon: CircleDollarSign,
    tone: "danger",
  },
  {
    id: "competitor",
    label: "Competitor mentions",
    description: "Alternatives the prospect named and how they compare in the buyer's words.",
    icon: Swords,
    tone: "neutral",
  },
  {
    id: "intent",
    label: "Intent & interest",
    description: "An overall read on interest level, with the statements that support it.",
    icon: Gauge,
    tone: "neutral",
  },
  {
    id: "performance",
    label: "Seller performance",
    description: "Discovery depth, listening and question quality, scored against the transcript.",
    icon: UserRoundCheck,
    tone: "neutral",
  },
  {
    id: "next-steps",
    label: "Recommended next steps",
    description: "Concrete actions to advance the deal, tied to what was actually agreed.",
    icon: ListChecks,
    tone: "neutral",
  },
  {
    id: "follow-up",
    label: "Follow-up email",
    description: "A ready-to-edit recap email that references the customer's own words.",
    icon: Mail,
    tone: "neutral",
  },
];

export function getFindingCategory(id: FindingCategoryId): FindingCategory {
  return findingCategories.find((c) => c.id === id)!;
}
