import { Cloud, Code2, Megaphone, Briefcase, ShieldCheck, Building2, type LucideIcon } from "lucide-react";

/**
 * Domain playbooks: the discovery topics a seller in each B2B service domain
 * should cover. The domain agent picks the domain and scores coverage of its
 * topics. Kept in code so the checklists are reviewable and stable.
 */

export const DOMAIN_IDS = ["it_cloud", "cybersecurity", "software_development", "marketing_agency", "consulting", "other_b2b"] as const;
export type DomainId = (typeof DOMAIN_IDS)[number];

export type DomainTopic = { id: string; label: string; why: string };
export type DomainPlaybook = { id: DomainId; label: string; icon: LucideIcon; topics: DomainTopic[] };

export const domainPlaybooks: Record<DomainId, DomainPlaybook> = {
  it_cloud: {
    id: "it_cloud",
    label: "IT & cloud services",
    icon: Cloud,
    topics: [
      { id: "current_environment", label: "Current environment", why: "Workloads, servers, versions and where they run set the scope." },
      { id: "business_impact", label: "Business impact of downtime", why: "Quantified impact justifies the investment." },
      { id: "migration_constraints", label: "Constraints and dependencies", why: "Legacy apps, data gravity and integrations drive risk and effort." },
      { id: "security_compliance", label: "Security, backup and compliance", why: "Insurer, regulator or customer requirements often set deadlines." },
      { id: "cost_model", label: "Cost model and budget owner", why: "Capex versus opex comparisons decide most cloud deals." },
      { id: "operating_model", label: "Who runs it afterwards", why: "Managed service versus in-house changes the offer." },
      { id: "timeline_drivers", label: "Timeline drivers", why: "Contract end dates, renewals and events create urgency." },
    ],
  },
  cybersecurity: {
    id: "cybersecurity",
    label: "Cybersecurity",
    icon: ShieldCheck,
    topics: [
      { id: "trigger_event", label: "Trigger event", why: "An incident, audit or customer demand explains why now." },
      { id: "frameworks", label: "Frameworks and audits", why: "SOC 2, ISO 27001, PCI or HIPAA define the deliverables." },
      { id: "current_controls", label: "Current controls and tooling", why: "Existing maturity sets the starting point and scope." },
      { id: "attack_surface", label: "Scope and attack surface", why: "Apps, APIs, cloud and endpoints drive effort and price." },
      { id: "internal_team", label: "Internal security team", why: "Team capacity decides between project and ongoing service." },
      { id: "deadline", label: "Deadline", why: "Procurement, audit or renewal dates set the timeline." },
      { id: "budget_approval", label: "Budget and approval", why: "Security spend often needs executive or board sign-off." },
    ],
  },
  software_development: {
    id: "software_development",
    label: "Software development",
    icon: Code2,
    topics: [
      { id: "product_goal", label: "Product goal and users", why: "What success looks like for the people who will use it." },
      { id: "scope_features", label: "Scope and must-have features", why: "Separates the first release from the wish list." },
      { id: "tech_constraints", label: "Tech stack and integrations", why: "Existing systems shape architecture and estimates." },
      { id: "team_model", label: "Team and engagement model", why: "Fixed scope, time and materials, or team augmentation." },
      { id: "budget_range", label: "Budget range", why: "Without it, proposals miss in either direction." },
      { id: "launch_date", label: "Launch date and drivers", why: "A real date makes the plan concrete." },
      { id: "decision_process", label: "Decision process", why: "Who evaluates vendors and how." },
    ],
  },
  marketing_agency: {
    id: "marketing_agency",
    label: "Marketing agency",
    icon: Megaphone,
    topics: [
      { id: "business_goal", label: "Business goal and KPI", why: "Leads, revenue or awareness, measured how." },
      { id: "current_performance", label: "Current performance baseline", why: "Traffic, conversion and pipeline numbers to improve on." },
      { id: "audience", label: "Target audience and channels", why: "Who to reach and where." },
      { id: "past_agencies", label: "Past agencies and what failed", why: "Avoids repeating what didn't work." },
      { id: "budget_split", label: "Budget, fees and ad spend", why: "Separates the agency fee from media spend." },
      { id: "stakeholders", label: "Stakeholders and approvals", why: "Brand, sales and finance often all sign off." },
      { id: "timeline", label: "Timeline and launches", why: "Campaigns tied to launches or seasons." },
    ],
  },
  consulting: {
    id: "consulting",
    label: "Consulting",
    icon: Briefcase,
    topics: [
      { id: "problem_statement", label: "Problem statement", why: "The business problem in the client's words." },
      { id: "desired_outcome", label: "Desired outcome", why: "What changes if the engagement succeeds." },
      { id: "previous_attempts", label: "Previous attempts", why: "What has been tried and why it stalled." },
      { id: "sponsor", label: "Executive sponsor", why: "Who owns the outcome and the budget." },
      { id: "scope_deliverables", label: "Scope and deliverables", why: "Advice, implementation or both." },
      { id: "budget", label: "Budget", why: "Day rates versus fixed fee expectations." },
      { id: "timing", label: "Timing", why: "When results are needed and why." },
    ],
  },
  other_b2b: {
    id: "other_b2b",
    label: "B2B services",
    icon: Building2,
    topics: [
      { id: "pain", label: "Core problem", why: "What the customer needs solved." },
      { id: "impact", label: "Business impact", why: "What the problem costs them." },
      { id: "current_solution", label: "Current solution", why: "What they use today and why it falls short." },
      { id: "decision_makers", label: "Decision makers", why: "Who decides and who influences." },
      { id: "budget", label: "Budget", why: "Whether money is allocated." },
      { id: "timeline", label: "Timeline", why: "When they need it and why." },
    ],
  },
};

/** The checklists as text, for the domain agent's prompt. */
export function playbooksForPrompt(): string {
  return DOMAIN_IDS.map((id) => {
    const p = domainPlaybooks[id];
    return `${id} (${p.label}):\n${p.topics.map((t) => `  - ${t.id}: ${t.label}. ${t.why}`).join("\n")}`;
  }).join("\n");
}
