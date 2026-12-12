import {
  AlertTriangle,
  Activity,
  CircleDollarSign,
  ClipboardCheck,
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
 * The analysis dimensions Closely reports on. `tone` maps to a Badge
 * variant: semantic colour is used only where it carries meaning.
 */
export type FindingCategoryId =
  | "buying-signal"
  | "pain-point"
  | "objection"
  | "missed-opportunity"
  | "competitor"
  | "intent"
  | "sentiment"
  | "qualification"
  | "risks"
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
    description: "A 0–100 read on how interested the customer is, with the statements behind it.",
    icon: Gauge,
    tone: "neutral",
  },
  {
    id: "sentiment",
    label: "Sentiment & outcome",
    description: "How the customer's mood moved through the call, and whether it moved the deal forward.",
    icon: Activity,
    tone: "neutral",
  },
  {
    id: "qualification",
    label: "BANT qualification",
    description: "Budget, authority, need and timeline: what's confirmed, and what to ask next.",
    icon: ClipboardCheck,
    tone: "neutral",
  },
  {
    id: "risks",
    label: "Deal risks",
    description: "What could stall or stop the deal, ranked by severity, with how to reduce each risk.",
    icon: AlertTriangle,
    tone: "warning",
  },
  {
    id: "performance",
    label: "Call score & coaching",
    description: "Five skills scored 0–10, talk-time balance, and the questions to ask next time.",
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
