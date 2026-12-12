import { computeMetrics } from "@/lib/ai/metrics";
import { preprocessTranscript } from "@/lib/ai/preprocess";
import type { AnalysisResult, CoachAgentOutput, DealAgentOutput, DomainAgentOutput, DynamicsAgentOutput, LeadAgentOutput, ModelOutput } from "@/lib/ai/schema";
import { verifyAnalysis } from "@/lib/ai/verify";
import previewAgents from "@/lib/data/preview-agents.json" with { type: "json" };
import { getSampleConversation } from "@/lib/samples";

/**
 * Hand-written sample reports for preview mode, one per fictional transcript
 * in samples.ts. They pass through the same evidence verification as real
 * model output, so a quote that isn't verbatim would be dropped (and the
 * unit tests fail).
 *
 * The v2 sections (speaker roles, call score, sentiment, qualification,
 * risks) live in preview-agents.json: generated from the same fictional
 * transcripts by `npm run preview-agents` (or written by hand), and verified
 * here the same way.
 * Hand-written findings above take precedence over the generated ones.
 */

type PreviewAgents = {
  speakers: DealAgentOutput["speakers"];
  customer_questions: DealAgentOutput["customer_questions"];
  coach: Pick<CoachAgentOutput, "dimensions" | "coaching_summary" | "questions_to_ask">;
  dynamics: DynamicsAgentOutput;
  domain?: DomainAgentOutput | null;
  brief?: LeadAgentOutput | null;
};
const agents = previewAgents as unknown as Record<string, PreviewAgents | undefined>;

const C = "Customer";
const R = "Rep";

const outputs: Record<string, ModelOutput> = {
  "cloud-migration-discovery": {
    summary:
      "Kestrel Freight's main host is five years old and its hardware support ends in September; one of two outages this year took dispatch routing offline for about six hours. The CFO compares cloud costs with buying new hardware, and the customer has a lower quote from Stratus Networks that requires a three-year commitment. The rep agreed to a technical assessment of the fourteen VMs.",
    customer_needs: [
      {
        title: "Move routing and the database off the old host before September",
        explanation: "Defines success for the year, with a hard date.",
        basis: "stated",
        confidence: "high",
        evidence: [{ turn_id: "T22", speaker: C, quote: "Routing and the database off that old host before September, and something I can show the insurer." }],
      },
      {
        title: "Annual terms rather than a long lock-in",
        explanation: "Possible acquisition or ERP change makes a long commitment risky for them.",
        basis: "stated",
        confidence: "high",
        evidence: [{ turn_id: "T14", speaker: C, quote: "If we're acquired or change the ERP, I don't want to be locked in." }],
      },
    ],
    pain_points: [
      {
        title: "Outages stop dispatch",
        explanation: "The last outage took routing offline for about six hours and cost most of a day of dispatch efficiency.",
        basis: "stated",
        confidence: "high",
        evidence: [
          { turn_id: "T4", speaker: C, quote: "The last one took our routing system offline for about six hours on a Monday." },
          { turn_id: "T6", speaker: C, quote: "I'd say we lost most of a day of dispatch efficiency." },
        ],
      },
      {
        title: "Backups sit in the same room as production",
        explanation: "A fire or ransomware event would take out both.",
        basis: "stated",
        confidence: "high",
        evidence: [{ turn_id: "T16", speaker: C, quote: "Nightly backups to a NAS in the same room." }],
      },
    ],
    buying_signals: [
      {
        title: "Hard deadline: hardware support ends in September",
        explanation: "A fixed date the customer can't move.",
        basis: "stated",
        confidence: "high",
        strength: "strong",
        evidence: [{ turn_id: "T2", speaker: C, quote: "our hardware support contract ends in September. If that box goes down, dispatch stops." }],
      },
      {
        title: "Customer offered access to the ERP owner",
        explanation: "Agreed to the technical assessment and offered to set up time.",
        basis: "stated",
        confidence: "high",
        strength: "moderate",
        evidence: [{ turn_id: "T24", speaker: C, quote: "I can get you time with him next week." }],
      },
      {
        title: "Asked for material to forward to the CFO",
        explanation: "The champion is preparing to sell internally.",
        basis: "stated",
        confidence: "medium",
        strength: "moderate",
        evidence: [{ turn_id: "T26", speaker: C, quote: "Include something I can forward to Dana if you can." }],
      },
    ],
    objections: [
      {
        title: "Monthly cloud cost vs. buying new hardware",
        explanation: "The CFO will compare recurring cost with a one-off hardware purchase.",
        basis: "stated",
        confidence: "high",
        status: "partially_resolved",
        suggested_response:
          "Send the three-year cost model the rep mentioned, including hardware refresh, power and support time, in a form Marcus can forward to Dana.",
        evidence: [{ turn_id: "T10", speaker: C, quote: "She's going to ask about monthly cost versus just buying new hardware." }],
      },
    ],
    missed_opportunities: [
      {
        title: "Offsite backup wasn't proposed before the November insurance renewal",
        explanation:
          "The customer named an unmet insurer requirement with a deadline; the rep asked when the renewal was but didn't scope a backup or recovery service.",
        basis: "inferred",
        confidence: "medium",
        recommendation: "Add an offsite backup and recovery option to the assessment proposal and reference the insurer's questionnaire.",
        evidence: [
          { turn_id: "T18", speaker: C, quote: "Our insurer asked about offsite backups in the renewal questionnaire." },
          { turn_id: "T20", speaker: C, quote: "November." },
        ],
      },
    ],
    competitor_mentions: [
      {
        competitor: "Stratus Networks",
        context: "Quoted lower than expected but required a three-year commitment up front, which concerns the customer.",
        sentiment: "neutral",
        evidence: [{ turn_id: "T12", speaker: C, quote: "Their quote was lower, but they wanted a three-year commitment up front." }],
      },
    ],
    interest: {
      score: 78,
      rationale: "A hard deadline, an active evaluation, and a concrete next step with the ERP owner.",
      evidence: [{ turn_id: "T24", speaker: C, quote: "That's Leo on my team." }],
    },
    rep_performance: {
      strengths: [
        {
          title: "Quantified the impact of the outage",
          explanation: "Asked what the downtime cost, which surfaced the dispatch impact.",
          basis: "stated",
          confidence: "high",
          evidence: [{ turn_id: "T5", speaker: R, quote: "What did those six hours cost, roughly?" }],
        },
      ],
      improvements: [
        {
          title: "Didn't confirm the CFO's approval process",
          explanation: "Learned the twenty-thousand sign-off threshold but didn't ask how Dana evaluates proposals or when.",
          basis: "inferred",
          confidence: "medium",
          evidence: [{ turn_id: "T10", speaker: C, quote: "Our CFO, Dana Ortiz, signs off on anything over twenty thousand." }],
        },
      ],
    },
    next_steps: [
      { action: "Send today's summary and propose two times for the technical assessment", owner: "rep", timing: "Today", rationale: "Committed to on the call." },
      { action: "Book 30 minutes with Leo to review the ERP and the fourteen VMs", owner: "both", timing: "Next week", rationale: "The customer offered access." },
      { action: "Prepare a forwardable cost comparison for Dana", owner: "rep", rationale: "The CFO will compare monthly cost with new hardware." },
    ],
    follow_up_email: {
      subject: "Kestrel Freight: summary and assessment times",
      body: "Hi Marcus,\n\nThanks for walking me through the setup today. My notes:\n\n- Your hardware support contract ends in September, and routing plus the SQL Server database need to be off the current host before then.\n- The outage earlier this year took routing offline for about six hours.\n- Backups currently run nightly to a NAS in the same room, and your insurer asked about offsite backups ahead of the November renewal.\n- Annual terms matter to you given a possible acquisition or ERP change.\n\nNext step is a technical assessment of the fourteen VMs. Could Leo do 30 minutes next week? I'll send two time options separately.\n\nI'll also put together a cost comparison you can forward to Dana.\n\nBest,\nPriya",
    },
    data_quality: { transcript_quality: "good", speaker_labels_detected: true, notes: "" },
  },

  "security-readiness-call": {
    summary:
      "Ledgerline lost about six weeks on an enterprise deal for lack of a SOC 2 report and has two more enterprise prospects asking for one. They have never had a formal penetration test, are concerned about consultant cost, and have a compliance platform demo with Vantix next week.",
    customer_needs: [
      {
        title: "Pen test report and SOC 2 Type 1 plan before Q2",
        explanation: "Needed for a bank prospect's procurement.",
        basis: "stated",
        confidence: "high",
        evidence: [{ turn_id: "T18", speaker: C, quote: "If we can show a pen test report and a SOC 2 Type 1 plan by then, I think we're in good shape." }],
      },
    ],
    pain_points: [
      {
        title: "Security reviews are delaying deals",
        explanation: "About six weeks lost on the last enterprise deal.",
        basis: "stated",
        confidence: "high",
        evidence: [{ turn_id: "T2", speaker: C, quote: "We lost about six weeks on our last enterprise deal" }],
      },
      {
        title: "Security work rests on one stretched engineer",
        explanation: "One engineer spends about a fifth of her time on security.",
        basis: "stated",
        confidence: "high",
        evidence: [{ turn_id: "T8", speaker: C, quote: "one of whom spends maybe twenty percent of her time on security." }],
      },
    ],
    buying_signals: [
      {
        title: "Bank prospect starts procurement in Q2",
        explanation: "External deadline driving the purchase.",
        basis: "stated",
        confidence: "high",
        strength: "strong",
        evidence: [{ turn_id: "T18", speaker: C, quote: "One of them, a bank, wants to start procurement in Q2." }],
      },
      {
        title: "Asked for a proposal before the competing demo",
        explanation: "Wants to compare before Thursday.",
        basis: "stated",
        confidence: "high",
        strength: "moderate",
        evidence: [{ turn_id: "T24", speaker: C, quote: "Can you get us a proposal before our Vantix demo on Thursday?" }],
      },
      {
        title: "Interest in the fractional security lead",
        explanation: "Sees it as a fix for the stretched engineer.",
        basis: "stated",
        confidence: "medium",
        strength: "moderate",
        evidence: [{ turn_id: "T22", speaker: C, quote: "That might actually solve the problem of my engineer being stretched thin." }],
      },
    ],
    objections: [
      {
        title: "Pen-test pricing felt high",
        explanation: "A previous $40k quote anchors expectations.",
        basis: "stated",
        confidence: "high",
        status: "partially_resolved",
        suggested_response: "Share a scoped estimate for the web app and public API only, before Thursday's demo.",
        evidence: [{ turn_id: "T12", speaker: C, quote: "Last time we got a quote for a pen test it was forty thousand dollars, which felt high for a startup." }],
      },
    ],
    missed_opportunities: [
      {
        title: "Policy documentation wasn't scoped",
        explanation: "The customer said almost nothing is written down as policy, which SOC 2 requires; the rep moved on without offering help.",
        basis: "inferred",
        confidence: "medium",
        recommendation: "Include policy writing as an option in the proposal, alongside the pen test.",
        evidence: [{ turn_id: "T6", speaker: C, quote: "But almost nothing is written down as policy." }],
      },
    ],
    competitor_mentions: [
      {
        competitor: "Vantix",
        context: "Compliance automation platform with a demo booked; the customer heard it can deliver SOC 2 in a month.",
        sentiment: "neutral",
        evidence: [{ turn_id: "T10", speaker: C, quote: "We have a demo with Vantix next week." }],
      },
    ],
    interest: {
      score: 64,
      rationale: "Clear need and deadline, but cost concerns and a competing evaluation in progress.",
      evidence: [{ turn_id: "T20", speaker: C, quote: "He's on board in principle." }],
    },
    rep_performance: {
      strengths: [
        {
          title: "Reframed the competitor without dismissing it",
          explanation: "Explained what compliance platforms do and don't cover.",
          basis: "stated",
          confidence: "high",
          evidence: [{ turn_id: "T11", speaker: R, quote: "The part they don't do is the actual security work, like the pen test and fixing what it finds." }],
        },
      ],
      improvements: [
        {
          title: "Left price open with a competing demo days away",
          explanation: "Declining to give any range may push the customer toward the platform's quick-win message.",
          basis: "inferred",
          confidence: "low",
          evidence: [{ turn_id: "T15", speaker: R, quote: "I'd rather scope it properly before I give you a number." }],
        },
      ],
    },
    next_steps: [
      { action: "Share the architecture diagram", owner: "customer", timing: "After the call", rationale: "Needed to scope the pen test." },
      { action: "Send a scoped proposal including the fractional security lead option", owner: "rep", timing: "Wednesday", rationale: "Requested before the Thursday demo." },
    ],
    follow_up_email: {
      subject: "Ledgerline: pen test scope and next steps",
      body: "Hi Aisha,\n\nThanks for the time today. To recap:\n\n- You need a pen test report and a SOC 2 Type 1 plan before your bank prospect starts procurement in Q2.\n- In scope: one web app, one public API, and the mobile app wrapper.\n- You'd also like details on the fractional security lead arrangement.\n\nOnce you share the architecture diagram, I'll scope the test and aim to send a proposal by Wednesday, ahead of your Thursday demo.\n\nBest,\nTom",
    },
    data_quality: { transcript_quality: "good", speaker_labels_detected: true, notes: "" },
  },

  "agency-website-retainer": {
    summary:
      "Halvorsen Pumps' inbound quote requests fell from about forty to fifteen a month after a hosting move broke product pages. The budget is around thirty-five thousand against a forty-eight thousand proposal; the rep offered to phase the work and will send a revised proposal by Friday.",
    customer_needs: [
      {
        title: "Easier access to spec sheets for distributors",
        explanation: "The sales director's main criterion.",
        basis: "stated",
        confidence: "high",
        evidence: [{ turn_id: "T14", speaker: C, quote: "She mostly cares whether the site makes it easier for distributors to find spec sheets." }],
      },
    ],
    pain_points: [
      {
        title: "Inbound leads dropped by more than half",
        explanation: "From about forty quote requests a month to about fifteen.",
        basis: "stated",
        confidence: "high",
        evidence: [
          { turn_id: "T6", speaker: C, quote: "We used to get around forty quote requests a month through the site." },
          { turn_id: "T6", speaker: C, quote: "Now it's closer to fifteen." },
        ],
      },
    ],
    buying_signals: [
      {
        title: "Sales director wants it fixed this year",
        explanation: "Executive urgency after seeing the audit.",
        basis: "stated",
        confidence: "high",
        strength: "strong",
        evidence: [{ turn_id: "T4", speaker: C, quote: "She wants it fixed this year." }],
      },
      {
        title: "Could start next month",
        explanation: "Conditional on the sales director's sign-off.",
        basis: "stated",
        confidence: "high",
        strength: "strong",
        evidence: [{ turn_id: "T20", speaker: C, quote: "If Ines signs off, we could start next month." }],
      },
    ],
    objections: [
      {
        title: "Proposal exceeds this year's budget",
        explanation: "Budget around thirty-five thousand against a forty-eight thousand proposal.",
        basis: "stated",
        confidence: "high",
        status: "resolved",
        suggested_response: "Keep phase one under budget, as agreed, and show the phase-two scope separately.",
        evidence: [{ turn_id: "T10", speaker: C, quote: "Our budget for this year is around thirty-five thousand, and the proposal was forty-eight." }],
      },
    ],
    missed_opportunities: [],
    competitor_mentions: [
      {
        competitor: "Northgate Digital",
        context: "Pitched at a lower price but has no manufacturing clients.",
        sentiment: "negative",
        evidence: [{ turn_id: "T16", speaker: C, quote: "They were cheaper but they had no manufacturing clients." }],
      },
    ],
    interest: {
      score: 74,
      rationale: "Budget, urgency and a start date are in place; approval from the sales director is the remaining step.",
      evidence: [{ turn_id: "T12", speaker: C, quote: "That would be easier to get approved." }],
    },
    rep_performance: {
      strengths: [
        {
          title: "Turned the budget gap into a phased plan",
          explanation: "Proposed phasing instead of discounting.",
          basis: "stated",
          confidence: "high",
          evidence: [{ turn_id: "T11", speaker: R, quote: "We could phase it: technical SEO fixes and the product catalogue first, then the full redesign next financial year." }],
        },
      ],
      improvements: [],
    },
    next_steps: [
      { action: "Send a revised two-phase proposal with phase one under budget", owner: "rep", timing: "Friday", rationale: "Committed to on the call." },
      { action: "Share the two industrial equipment case studies", owner: "rep", rationale: "Counters the competitor's pitch." },
    ],
    follow_up_email: {
      subject: "Halvorsen Pumps: phased proposal by Friday",
      body: "Hi Gareth,\n\nThanks for the conversation. As discussed, I'll send a revised proposal by Friday split into two phases, with phase one under your budget. Phase one will cover the technical SEO fixes, the product catalogue and a distributor portal with downloadable spec sheets.\n\nI'll also share the two case studies from our industrial equipment clients.\n\nBest,\nElena",
    },
    data_quality: { transcript_quality: "good", speaker_labels_detected: true, notes: "" },
  },
};

export type PreviewReport = { sampleId: string; result: AnalysisResult; transcript: string };

export function getPreviewReport(sampleId: string): PreviewReport | null {
  const output = outputs[sampleId];
  const sample = getSampleConversation(sampleId);
  if (!output || !sample) return null;
  const pre = preprocessTranscript(sample.transcript);
  const extra = agents[sampleId];
  const result = verifyAnalysis(
    output,
    pre.turns,
    { model: "sample (fictional)", speakerLabelsDetected: pre.speakerLabelsDetected },
    extra
      ? {
          speakers: extra.speakers,
          customer_questions: extra.customer_questions,
          // Strengths, improvements and missed opportunities stay hand-written.
          coach: { ...extra.coach, rep_performance: output.rep_performance, missed_opportunities: output.missed_opportunities },
          dynamics: extra.dynamics,
          domain: extra.domain ?? null,
          metrics: computeMetrics(pre.turns, extra.speakers, pre.speakerLabelsDetected),
        }
      : {}
  );
  // The brief is a synthesis without quotes; it is attached after verification.
  const withBrief: AnalysisResult = extra?.brief
    ? { ...result, brief: extra.brief, meta: { ...result.meta, agents: result.meta.agents && { ...result.meta.agents, lead: "ok" } } }
    : result;
  return { sampleId, result: withBrief, transcript: sample.transcript };
}

export const PREVIEW_REPORT_SAMPLE_IDS = Object.keys(outputs);
