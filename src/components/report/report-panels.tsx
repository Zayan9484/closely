"use client";

import { healthCopy } from "@/components/report/health-copy";
import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  CalendarClock,
  CheckCircle2,
  CircleDashed,
  CircleHelp,
  Copy,
  Flag,
  Gauge,
  HeartPulse,
  HelpCircle,
  Lightbulb,
  ListChecks,
  Mail,
  MessageCircleQuestion,
  MessageSquareQuote,
  MessagesSquare,
  Minus,
  PieChart,
  Search,
  ShieldAlert,
  Sparkles,
  Swords,
  Target,
  ThumbsUp,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { DimensionBars, ScoreBar, ScoreRing, SentimentTimeline, SpeakerLanes, TalkShareBar, TopicBars } from "@/components/report/charts";
import { EvidenceQuote } from "@/components/report/evidence-quote";
import { FindingCard } from "@/components/report/finding-card";
import { InterestBadge } from "@/components/report/interest-badge";
import { CrmNotesCard, DealBriefCard } from "@/components/report/report-extra";
import { EmptyNote, ReportCard, StatTile, Unavailable, useReportNav } from "@/components/report/report-ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DotLabel, type DotTone } from "@/components/ui/dot";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Turn } from "@/lib/ai/preprocess";
import { QUALIFICATION_KEYS, type AnalysisResult, type Finding, type QualificationKey } from "@/lib/ai/schema";
import { roleLookup, type SpeakerRole } from "@/lib/ai/metrics";
import type { ConversationStats, DealHealth, TimelineTurn, TopicShare } from "@/lib/insights";
import { callScoreLabel } from "@/lib/scores";
import { cn } from "@/lib/utils";

type R = AnalysisResult;

const confidenceLabel = { high: "High confidence", medium: "Medium confidence", low: "Low confidence" } as const;
const strengthCopy: Record<"strong" | "moderate" | "weak", { label: string; tone: DotTone }> = {
  strong: { label: "Strong", tone: "success" },
  moderate: { label: "Moderate", tone: "neutral" },
  weak: { label: "Weak", tone: "neutral" },
};
const statusCopy: Record<"resolved" | "partially_resolved" | "unresolved", { label: string; tone: DotTone }> = {
  resolved: { label: "Resolved", tone: "success" },
  partially_resolved: { label: "Partially resolved", tone: "warning" },
  unresolved: { label: "Unresolved", tone: "danger" },
};
const ownerCopy = { rep: "You", customer: "Customer", both: "Both" } as const;
const sentimentCopy = { positive: "Positive", neutral: "Neutral", negative: "Negative" } as const;

function useFindingProps() {
  const { showTurn } = useReportNav();
  return (f: Finding) => ({
    title: f.title,
    basis: f.basis,
    explanation: f.explanation,
    meta: confidenceLabel[f.confidence],
    evidence: f.evidence.map((e) => ({ turnId: e.turn_id, speaker: e.speaker, quote: e.quote })),
    onSelectEvidence: showTurn,
  });
}

/** A finding in its own card. */
function FindingTile(props: React.ComponentProps<typeof FindingCard>) {
  return <FindingCard {...props} className="rounded-card border bg-card shadow-card p-5" />;
}

function CountLink({ icon: Icon, label, count, detail, tab }: { icon: LucideIcon; label: string; count: number; detail?: string; tab: string }) {
  const { openTab } = useReportNav();
  return (
    <li>
      <button
        type="button"
        onClick={() => openTab(tab)}
        className="flex w-full items-center gap-3 rounded-control px-2 py-2 text-left transition-colors duration-150 ease-out outline-hidden hover:bg-accent focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring"
      >
        <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="min-w-0 flex-1 text-body text-foreground">{label}</span>
        {detail && <span className="text-meta text-muted-foreground">{detail}</span>}
        <span className="w-6 text-right text-label text-foreground tabular">{count}</span>
      </button>
    </li>
  );
}

const outcomeCopy = {
  positive: { label: "Positive", icon: TrendingUp, tone: "success", context: "Moved the deal forward" },
  neutral: { label: "Neutral", icon: Minus, tone: "neutral", context: "Deal stayed where it was" },
  negative: { label: "Negative", icon: TrendingDown, tone: "danger", context: "Set the deal back" },
} as const;

export { healthCopy };

/** Everything the panels need, derived once in ReportView. */
export type ReportData = {
  result: R;
  turns: Turn[];
  timeline: TimelineTurn[];
  stats: ConversationStats | null;
  health: DealHealth | null;
  topics: TopicShare[];
};

// ---------------------------------------------------------------------------
// Overview

export function OverviewPanel({ data }: { data: ReportData }) {
  const { result, timeline, health, topics } = data;
  const { showTurn, openTab } = useReportNav();
  const outcome = result.sentiment ? outcomeCopy[result.sentiment.outcome] : null;
  const share = result.metrics?.talk_share;
  const unresolved = result.objections.filter((o) => o.status !== "resolved").length;
  const strong = result.buying_signals.filter((s) => s.strength === "strong").length;
  const highRisks = result.risks?.filter((r) => r.severity === "high").length ?? 0;
  const unanswered = result.customer_questions?.filter((q) => q.status !== "answered").length ?? 0;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {health ? (
          <button
            type="button"
            onClick={() => openTab("qualification")}
            className="group relative isolate flex min-w-0 items-center gap-4 overflow-hidden rounded-card border bg-card p-5 text-left shadow-card transition-[box-shadow,transform] duration-200 ease-out outline-hidden hover:-translate-y-0.5 hover:shadow-card-hover focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring"
          >
            <span className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br from-sky-subtle via-card/60 to-card" aria-hidden="true" />
            <span className="pointer-events-none absolute -top-12 -right-12 -z-10 size-32 rounded-full bg-sky/25 blur-2xl" aria-hidden="true" />
            <span className="relative shrink-0">
              <ScoreRing value={health.score} />
              <span className="absolute inset-0 flex items-center justify-center text-subheading text-foreground tabular">{health.score}</span>
            </span>
            <span className="min-w-0">
              <span className="block text-eyebrow text-muted-foreground">Deal health</span>
              <span className={cn("mt-0.5 block text-heading", healthCopy[health.band].className)}>{healthCopy[health.band].label}</span>
              <span className="mt-0.5 block text-meta text-muted-foreground">Interest, BANT, outcome, risks</span>
            </span>
          </button>
        ) : (
          <StatTile icon={HeartPulse} label="Deal health" value="—" context="Not available for this report" tone="sky" />
        )}
        <StatTile
          icon={Gauge}
          label="Customer interest"
          value={result.interest.score}
          suffix="/100"
          context={<InterestBadge score={result.interest.score} />}
          tone="brand"
        >
          <ScoreBar value={result.interest.score} label="Customer interest" className="bg-chart-customer" />
        </StatTile>
        {result.call_score ? (
          <StatTile
            icon={Award}
            label="Call score"
            value={result.call_score.score}
            suffix="/100"
            context={callScoreLabel(result.call_score.score)}
            tone="violet"
          >
            <ScoreBar value={result.call_score.score} label="Call score" className="bg-chart-rep" />
          </StatTile>
        ) : (
          <StatTile icon={Award} label="Call score" value="—" context="Not available for this report" tone="violet" />
        )}
        {outcome ? (
          <StatTile icon={outcome.icon} label="Call outcome" value={outcome.label} context={outcome.context} tone={outcome.tone} />
        ) : (
          <StatTile icon={TrendingUp} label="Call outcome" value="—" context="Not available for this report" tone="success" />
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {result.brief ? (
          <DealBriefCard result={result} className="lg:col-span-2" />
        ) : (
        <ReportCard title="Summary" icon={Sparkles} className="lg:col-span-2">
            <p className="prose-measure text-prose text-foreground">{result.summary}</p>
            {result.sentiment && (
              <p className="prose-measure mt-3 text-body text-muted-foreground">
                <span className="text-label text-foreground">Outcome: </span>
                {result.sentiment.outcome_rationale}
              </p>
            )}
            <h4 className="mt-5 text-label text-foreground">Why this interest score</h4>
            <p className="prose-measure mt-1 text-body text-muted-foreground">{result.interest.rationale}</p>
            {result.interest.evidence.length > 0 && (
              <div className="mt-3 space-y-2">
                {result.interest.evidence.map((e, i) => (
                  <EvidenceQuote key={i} speaker={e.speaker} turnId={e.turn_id} quote={e.quote} onSelect={() => showTurn(e.turn_id)} />
                ))}
              </div>
            )}
          </ReportCard>
        )}

        <ReportCard title="At a glance" icon={ListChecks} bodyClassName="px-3 pb-3">
          <ul className="space-y-0.5">
            <CountLink icon={TrendingUp} label="Buying signals" count={result.buying_signals.length} detail={strong ? `${strong} strong` : undefined} tab="insights" />
            <CountLink icon={ShieldAlert} label="Objections" count={result.objections.length} detail={unresolved ? `${unresolved} open` : undefined} tab="insights" />
            {result.customer_questions && (
              <CountLink icon={MessageCircleQuestion} label="Customer questions" count={result.customer_questions.length} detail={unanswered ? `${unanswered} open` : undefined} tab="insights" />
            )}
            <CountLink icon={Target} label="Needs & pains" count={result.customer_needs.length + result.pain_points.length} tab="insights" />
            <CountLink icon={Swords} label="Competitors" count={result.competitor_mentions.length} tab="insights" />
            {result.stakeholders && <CountLink icon={Users} label="Stakeholders" count={result.stakeholders.length} tab="qualification" />}
            {result.risks && <CountLink icon={AlertTriangle} label="Deal risks" count={result.risks.length} detail={highRisks ? `${highRisks} high` : undefined} tab="qualification" />}
            <CountLink icon={Lightbulb} label="Missed opportunities" count={result.missed_opportunities.length} tab="coaching" />
            <CountLink icon={ListChecks} label="Next steps" count={result.next_steps.length} tab="follow-up" />
          </ul>
        </ReportCard>
      </div>

      {result.sentiment && result.sentiment.segments.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-3">
          <ReportCard
            title="Customer sentiment through the call"
            icon={Activity}
            description={`Overall ${result.sentiment.overall}. Hover a phase for what drove it; select it to read that part.`}
            className="lg:col-span-2"
          >
            <SentimentTimeline segments={result.sentiment.segments} timeline={timeline} moments={result.key_moments} onSelectTurn={showTurn} />
          </ReportCard>
          <ReportCard title="Key moments" icon={Flag}>
            {result.key_moments?.length ? (
              <ul className="space-y-3">
                {result.key_moments.map((m, i) => (
                  <li key={i} className="flex gap-2.5">
                    <span
                      className={cn("mt-1 size-3 shrink-0 rounded-full border-2 border-card ring-1 ring-border", m.type === "positive" ? "bg-chart-positive" : "bg-chart-negative")}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-body text-foreground">
                        <span className="sr-only">{m.type === "positive" ? "Positive: " : "Negative: "}</span>
                        {m.title}
                      </p>
                      <button
                        type="button"
                        onClick={() => showTurn(m.evidence[0].turn_id)}
                        className="mt-0.5 text-left text-meta text-muted-foreground underline-offset-4 outline-hidden hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring"
                      >
                        {m.evidence[0].turn_id} · &ldquo;{m.evidence[0].quote}&rdquo;
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-body text-muted-foreground">No clear turning points.</p>
            )}
          </ReportCard>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        {topics.length > 0 && (
          <ReportCard title="Time by topic" icon={PieChart} description="Share of the conversation per phase.">
            <TopicBars topics={topics} />
          </ReportCard>
        )}
        {share && (
          <ReportCard title="Talk ratio" icon={MessagesSquare} description={`~${result.metrics!.estimated_minutes} min · ${result.metrics!.total_turns} turns`}>
            <TalkShareBar share={share} />
          </ReportCard>
        )}
        {result.next_steps.length > 0 && (
          <ReportCard
            title="Next steps"
            icon={ArrowRight}
            className={cn(!topics.length && !share && "lg:col-span-3")}
            action={
              <Button variant="ghost" size="sm" onClick={() => openTab("follow-up")}>
                All
                <ArrowRight data-icon="inline-end" />
              </Button>
            }
          >
            <NextStepList steps={result.next_steps.slice(0, 3)} compact />
          </ReportCard>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Deal insights

const questionStatus = {
  answered: { label: "Answered", variant: "success", icon: CheckCircle2 },
  partially_answered: { label: "Partly answered", variant: "warning", icon: CircleDashed },
  unanswered: { label: "Unanswered", variant: "danger", icon: CircleHelp },
} as const;

export function InsightsPanel({ result }: { result: R }) {
  const findingProps = useFindingProps();
  const { showTurn } = useReportNav();
  const needs = result.customer_needs.length + result.pain_points.length;
  const subtabs = [
    { id: "signals", label: "Buying signals", icon: TrendingUp, count: result.buying_signals.length },
    { id: "objections", label: "Objections", icon: ShieldAlert, count: result.objections.length },
    { id: "needs", label: "Needs & pains", icon: Target, count: needs },
    { id: "competitors", label: "Competitors", icon: Swords, count: result.competitor_mentions.length },
    ...(result.customer_questions
      ? [{ id: "questions", label: "Customer questions", icon: MessageCircleQuestion, count: result.customer_questions.length }]
      : []),
  ];
  return (
    <Tabs defaultValue="signals" className="gap-4">
      <TabsList variant="pill" aria-label="Deal insights">
        {subtabs.map((t) => (
          <TabsTrigger key={t.id} value={t.id}>
            <t.icon aria-hidden="true" />
            {t.label}
            <span className="text-meta text-muted-foreground tabular">{t.count}</span>
          </TabsTrigger>
        ))}
      </TabsList>

      <TabsContent value="signals">
        {result.buying_signals.length ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {result.buying_signals.map((f, i) => (
              <FindingTile key={i} {...findingProps(f)} tag={<DotLabel tone={strengthCopy[f.strength].tone}>{strengthCopy[f.strength].label}</DotLabel>} />
            ))}
          </div>
        ) : (
          <EmptyNote>No buying signals were found in this conversation.</EmptyNote>
        )}
      </TabsContent>

      <TabsContent value="objections">
        {result.objections.length ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {result.objections.map((f, i) => (
              <FindingTile key={i} {...findingProps(f)} tag={<DotLabel tone={statusCopy[f.status].tone}>{statusCopy[f.status].label}</DotLabel>}>
                <div className="mt-3 rounded-control bg-muted px-3.5 py-2.5">
                  <p className="flex items-center gap-1.5 text-label text-foreground">
                    <MessageSquareQuote className="size-4 text-muted-foreground" aria-hidden="true" />
                    Suggested response
                  </p>
                  <p className="mt-1 text-body text-foreground">{f.suggested_response}</p>
                </div>
              </FindingTile>
            ))}
          </div>
        ) : (
          <EmptyNote>No objections were raised.</EmptyNote>
        )}
      </TabsContent>

      <TabsContent value="needs">
        {needs ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {result.pain_points.map((f, i) => (
              <FindingTile key={`p${i}`} {...findingProps(f)} tag={<span>Pain point</span>} />
            ))}
            {result.customer_needs.map((f, i) => (
              <FindingTile key={`n${i}`} {...findingProps(f)} tag={<span>Need</span>} />
            ))}
          </div>
        ) : (
          <EmptyNote>No pain points or needs were identified.</EmptyNote>
        )}
      </TabsContent>

      {result.customer_questions && (
        <TabsContent value="questions">
          {result.customer_questions.length ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {result.customer_questions.map((q, i) => {
                const st = questionStatus[q.status];
                return (
                  <article key={i} className="rounded-card border bg-card shadow-card p-5">
                    <header className="flex items-start justify-between gap-3">
                      <h4 className="text-subheading text-foreground">{q.question}</h4>
                      <Badge variant={st.variant}>
                        <st.icon className="size-3" aria-hidden="true" />
                        {st.label}
                      </Badge>
                    </header>
                    <div className="mt-3 space-y-2">
                      {q.evidence.map((e, j) => (
                        <EvidenceQuote key={j} speaker={e.speaker} turnId={e.turn_id} quote={e.quote} onSelect={() => showTurn(e.turn_id)} />
                      ))}
                    </div>
                    <p className="mt-3 text-body text-muted-foreground">
                      <span className="text-label text-foreground">{q.status === "answered" ? "Answer: " : "Still owed: "}</span>
                      {q.answer_summary}
                    </p>
                  </article>
                );
              })}
            </div>
          ) : (
            <EmptyNote>The customer didn&apos;t ask any questions in this conversation.</EmptyNote>
          )}
        </TabsContent>
      )}

      <TabsContent value="competitors">
        {result.competitor_mentions.length ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {result.competitor_mentions.map((c, i) => (
              <FindingTile
                key={i}
                title={c.competitor}
                basis="stated"
                explanation={c.context}
                meta={`${sentimentCopy[c.sentiment]} sentiment`}
                evidence={c.evidence.map((e) => ({ turnId: e.turn_id, speaker: e.speaker, quote: e.quote }))}
                onSelectEvidence={showTurn}
              />
            ))}
          </div>
        ) : (
          <EmptyNote>No competitors were mentioned.</EmptyNote>
        )}
      </TabsContent>
    </Tabs>
  );
}

// ---------------------------------------------------------------------------
// Qualification & risks

const qualificationCopy: Record<QualificationKey, { label: string; icon: LucideIcon }> = {
  budget: { label: "Budget", icon: Wallet },
  authority: { label: "Authority", icon: UserCheck },
  need: { label: "Need", icon: Target },
  timeline: { label: "Timeline", icon: CalendarClock },
};
const qualificationStatus = {
  confirmed: { label: "Confirmed", variant: "success", icon: CheckCircle2 },
  partial: { label: "Partial", variant: "warning", icon: CircleDashed },
  unknown: { label: "Unknown", variant: "neutral", icon: CircleHelp },
} as const;
const severityCopy = {
  high: { label: "High", variant: "danger" },
  medium: { label: "Medium", variant: "warning" },
  low: { label: "Low", variant: "neutral" },
} as const;

const buyingRoleCopy = {
  decision_maker: "Decision maker",
  champion: "Champion",
  influencer: "Influencer",
  evaluator: "Evaluator",
  blocker: "Blocker",
  end_user: "End user",
  unknown: "Role unclear",
} as const;
const stanceCopy: Record<"supportive" | "neutral" | "skeptical" | "unknown", { label: string; tone: DotTone }> = {
  supportive: { label: "Supportive", tone: "success" },
  neutral: { label: "Neutral", tone: "neutral" },
  skeptical: { label: "Skeptical", tone: "warning" },
  unknown: { label: "Stance unknown", tone: "neutral" },
};

function DealHealthCard({ health }: { health: DealHealth }) {
  return (
    <ReportCard title="Deal health" icon={HeartPulse} description="A weighted blend of four signals, computed from this report.">
      <div className="grid gap-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
        <div className="flex items-center gap-4">
          <span className="relative">
            <ScoreRing value={health.score} size={88} />
            <span className="absolute inset-0 flex items-center justify-center text-metric text-foreground tabular">{health.score}</span>
          </span>
          <span>
            <span className={cn("block text-heading", healthCopy[health.band].className)}>{healthCopy[health.band].label}</span>
            <span className="block text-meta text-muted-foreground">70+ healthy · 45–69 needs attention</span>
          </span>
        </div>
        <ul className="space-y-3">
          {health.factors.map((f) => (
            <li key={f.key} className="grid grid-cols-[10.5rem_minmax(0,1fr)_auto] items-center gap-3">
              <span className="text-body text-foreground">
                {f.label} <span className="text-meta text-muted-foreground">{Math.round(f.weight * 100)}%</span>
              </span>
              <span className="h-2 rounded-full bg-muted" aria-hidden="true">
                <span className="block h-full rounded-full bg-chart-score" style={{ width: `${f.value * 100}%` }} />
              </span>
              <span className="text-right text-meta text-muted-foreground">{f.detail}</span>
            </li>
          ))}
        </ul>
      </div>
    </ReportCard>
  );
}

function Stakeholders({ people }: { people: NonNullable<R["stakeholders"]> }) {
  const { showTurn } = useReportNav();
  const customer = people.filter((p) => p.side === "customer");
  const others = people.filter((p) => p.side !== "customer");
  return (
    <section aria-labelledby="people-title">
      <h3 id="people-title" className="flex items-center gap-2 text-heading text-foreground">
        <Users className="size-4 text-muted-foreground" aria-hidden="true" />
        Stakeholders <span className="text-meta text-muted-foreground tabular">{people.length}</span>
      </h3>
      <p className="mt-1 text-meta text-muted-foreground">Who is involved in the decision, as far as this conversation shows.</p>
      {people.length ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[...customer, ...others].map((p, i) => {
            const initials = p.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
            return (
              <article key={i} className="flex flex-col rounded-card border bg-card shadow-card p-5">
                <header className="flex items-start gap-3">
                  <span
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-full text-caption",
                      p.side === "customer" ? "bg-chart-customer/15 text-foreground" : "bg-muted text-muted-foreground"
                    )}
                    aria-hidden="true"
                  >
                    {initials}
                  </span>
                  <div className="min-w-0">
                    <h4 className="truncate text-subheading text-foreground">{p.name}</h4>
                    <p className="truncate text-meta text-muted-foreground">
                      {[p.title, p.side === "seller" ? "Your side" : null, p.present ? "On the call" : "Mentioned"].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                </header>
                {p.side === "customer" && (
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Badge variant={p.buying_role === "decision_maker" ? "brand" : p.buying_role === "blocker" ? "danger" : "neutral"}>
                      {buyingRoleCopy[p.buying_role]}
                    </Badge>
                    <DotLabel tone={stanceCopy[p.stance].tone} className="text-muted-foreground">
                      {stanceCopy[p.stance].label}
                    </DotLabel>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => showTurn(p.evidence[0].turn_id)}
                  className="mt-3 text-left text-meta text-muted-foreground underline-offset-4 outline-hidden hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring"
                >
                  {p.evidence[0].turn_id} · &ldquo;{p.evidence[0].quote}&rdquo;
                </button>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-4">
          <EmptyNote>No one besides the speakers was identified.</EmptyNote>
        </div>
      )}
    </section>
  );
}

export function QualificationPanel({ data, failed }: { data: ReportData; failed: boolean }) {
  const { result, health } = data;
  const { showTurn } = useReportNav();
  if (!result.qualification || !result.risks) {
    return (
      <Unavailable icon={ShieldAlert} title={failed ? "This section couldn't be generated" : "Not available for this report"}>
        {failed
          ? "The qualification and risk analysis didn't finish for this conversation. The rest of the report is complete."
          : "Qualification and deal risks were added after this conversation was analyzed. New analyses include them."}
      </Unavailable>
    );
  }
  const q = result.qualification;
  const confirmed = QUALIFICATION_KEYS.filter((k) => q[k].status === "confirmed").length;
  const partial = QUALIFICATION_KEYS.filter((k) => q[k].status === "partial").length;
  const order = { high: 0, medium: 1, low: 2 } as const;
  const risks = [...result.risks].sort((a, b) => order[a.severity] - order[b.severity]);

  return (
    <div className="space-y-8">
      {health && <DealHealthCard health={health} />}
      <section aria-labelledby="bant-title">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 id="bant-title" className="text-heading text-foreground">
              Qualification (BANT)
            </h3>
            <p className="mt-1 text-meta text-muted-foreground">
              {confirmed} of 4 confirmed{partial ? `, ${partial} partial` : ""}. Each item shows what was said and what to ask next.
            </p>
          </div>
          <div className="flex h-2 w-40 gap-0.5" aria-hidden="true">
            {QUALIFICATION_KEYS.map((k) => (
              <span
                key={k}
                className={cn(
                  "flex-1 rounded-full",
                  q[k].status === "confirmed" ? "bg-success" : q[k].status === "partial" ? "bg-warning" : "bg-muted"
                )}
              />
            ))}
          </div>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {QUALIFICATION_KEYS.map((k) => {
            const item = q[k];
            const st = qualificationStatus[item.status];
            const Icon = qualificationCopy[k].icon;
            return (
              <article key={k} className="flex flex-col rounded-card border bg-card shadow-card p-5">
                <header className="flex items-center justify-between gap-3">
                  <h4 className="flex items-center gap-2 text-subheading text-foreground">
                    <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
                    {qualificationCopy[k].label}
                  </h4>
                  <Badge variant={st.variant}>
                    <st.icon className="size-3" aria-hidden="true" />
                    {st.label}
                  </Badge>
                </header>
                <p className="mt-2 text-body text-muted-foreground">{item.summary}</p>
                {item.evidence.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {item.evidence.map((e, i) => (
                      <EvidenceQuote key={i} speaker={e.speaker} turnId={e.turn_id} quote={e.quote} onSelect={() => showTurn(e.turn_id)} />
                    ))}
                  </div>
                )}
                <p className="mt-auto flex gap-2 pt-4 text-body text-foreground">
                  <HelpCircle className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span>
                    <span className="text-label">Ask next: </span>
                    {item.next_question}
                  </span>
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {result.stakeholders && <Stakeholders people={result.stakeholders} />}

      <section aria-labelledby="risks-title">
        <h3 id="risks-title" className="text-heading text-foreground">
          Deal risks <span className="text-meta text-muted-foreground tabular">{risks.length}</span>
        </h3>
        {risks.length ? (
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {risks.map((r, i) => (
              <article key={i} className="rounded-card border bg-card shadow-card p-5">
                <header className="flex items-start justify-between gap-3">
                  <h4 className="flex items-start gap-2 text-subheading text-foreground">
                    <AlertTriangle
                      className={cn("mt-0.5 size-4 shrink-0", r.severity === "high" ? "text-destructive-text" : r.severity === "medium" ? "text-warning" : "text-muted-foreground")}
                      aria-hidden="true"
                    />
                    {r.title}
                  </h4>
                  <Badge variant={severityCopy[r.severity].variant}>{severityCopy[r.severity].label}</Badge>
                </header>
                <p className="mt-2 text-body text-muted-foreground">{r.explanation}</p>
                {r.evidence.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {r.evidence.map((e, j) => (
                      <EvidenceQuote key={j} speaker={e.speaker} turnId={e.turn_id} quote={e.quote} onSelect={() => showTurn(e.turn_id)} />
                    ))}
                  </div>
                )}
                <p className="mt-3 rounded-control bg-muted px-3.5 py-2.5 text-body text-foreground">
                  <span className="text-label">How to reduce it: </span>
                  {r.mitigation}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-4">
            <EmptyNote>No significant risks were found.</EmptyNote>
          </div>
        )}
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Coaching

const fmtSec = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s` : `${s}s`);

export function CoachingPanel({ data, failed }: { data: ReportData; failed: boolean }) {
  const { result, timeline, stats } = data;
  const findingProps = useFindingProps();
  const { showTurn } = useReportNav();
  const m = result.metrics;
  const cs = result.call_score;

  return (
    <div className="space-y-6">
      {cs ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <ReportCard title="Call score" icon={Award}>
            <p className="flex items-baseline gap-1 text-metric text-foreground">
              {cs.score}
              <span className="text-meta text-muted-foreground">/100</span>
            </p>
            <p className="mt-1 text-label text-foreground">{callScoreLabel(cs.score)}</p>
            <div className="mt-3">
              <ScoreBar value={cs.score} label="Call score" className="bg-chart-rep" />
            </div>
            <p className="mt-4 text-body text-muted-foreground">{cs.coaching_summary}</p>
          </ReportCard>
          <ReportCard title="Score by skill" icon={Gauge} description="Each skill scored 0–10 against a fixed rubric." className="lg:col-span-2">
            <DimensionBars dimensions={cs.dimensions} />
          </ReportCard>
        </div>
      ) : (
        <Unavailable icon={Award} title={failed ? "The call score couldn't be generated" : "Call score not available for this report"}>
          {failed
            ? "The coaching analysis didn't finish for this conversation. Talk metrics below are computed from the transcript."
            : "Call scoring was added after this conversation was analyzed. New analyses include it."}
        </Unavailable>
      )}

      {!m?.talk_share && (
        <EmptyNote>Talk dynamics need speaker labels such as &ldquo;Customer:&rdquo; and &ldquo;Rep:&rdquo;. Add them to the transcript to see talk ratio, who spoke when and interactivity.</EmptyNote>
      )}
      {m?.talk_share && (
        <ReportCard title="Talk dynamics" icon={MessagesSquare} description="Computed from the transcript, not by the AI. Times are estimated at 150 words per minute.">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
            <div>
              <p className="text-label text-foreground">Talk ratio</p>
              <div className="mt-2">
                <TalkShareBar share={m.talk_share} />
              </div>
            </div>
            <div>
              <p className="text-label text-foreground">Who spoke when</p>
              <p className="text-meta text-muted-foreground">Select a turn to read it.</p>
              <div className="mt-3">
                <SpeakerLanes timeline={timeline} onSelectTurn={showTurn} />
              </div>
            </div>
          </div>
          {stats && (
            <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { k: "Interactivity", v: `${stats.interactivity}`, hint: "Speaker switches per minute" },
                { k: "Longest rep monologue", v: fmtSec(stats.longestRepMonologueSec), hint: "Shorter keeps the customer engaged" },
                { k: "Longest customer story", v: fmtSec(stats.longestCustomerStorySec), hint: "Longer usually means better discovery" },
                { k: "Rep questions", v: `${stats.repQuestions}`, hint: `Customer asked ${stats.customerQuestions}` },
              ].map((x) => (
                <div key={x.k} className="rounded-control border bg-background px-3.5 py-3">
                  <dt className="text-meta text-muted-foreground">{x.k}</dt>
                  <dd className="mt-1 text-title text-foreground tabular">{x.v}</dd>
                  <dd className="mt-0.5 text-caption text-muted-foreground">{x.hint}</dd>
                </div>
              ))}
            </dl>
          )}
        </ReportCard>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-labelledby="strengths-title" className="space-y-3">
          <h3 id="strengths-title" className="flex items-center gap-2 text-heading text-foreground">
            <ThumbsUp className="size-4 text-success" aria-hidden="true" />
            What went well
          </h3>
          {result.rep_performance.strengths.length ? (
            result.rep_performance.strengths.map((f, i) => <FindingTile key={i} {...findingProps(f)} />)
          ) : (
            <EmptyNote>No specific strengths were identified.</EmptyNote>
          )}
        </section>
        <section aria-labelledby="improve-title" className="space-y-3">
          <h3 id="improve-title" className="flex items-center gap-2 text-heading text-foreground">
            <Target className="size-4 text-warning" aria-hidden="true" />
            What to improve
          </h3>
          {result.rep_performance.improvements.length ? (
            result.rep_performance.improvements.map((f, i) => <FindingTile key={i} {...findingProps(f)} />)
          ) : (
            <EmptyNote>No specific improvements were identified.</EmptyNote>
          )}
        </section>
      </div>

      <section aria-labelledby="missed-title" className="space-y-3">
        <h3 id="missed-title" className="flex items-center gap-2 text-heading text-foreground">
          <Lightbulb className="size-4 text-muted-foreground" aria-hidden="true" />
          Missed opportunities <span className="text-meta text-muted-foreground tabular">{result.missed_opportunities.length}</span>
        </h3>
        {result.missed_opportunities.length ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {result.missed_opportunities.map((f, i) => (
              <FindingTile key={i} {...findingProps(f)}>
                <p className="mt-3 rounded-control bg-muted px-3.5 py-2.5 text-body text-foreground">
                  <span className="text-label">Recommendation: </span>
                  {f.recommendation}
                </p>
              </FindingTile>
            ))}
          </div>
        ) : (
          <EmptyNote>No missed opportunities were found.</EmptyNote>
        )}
      </section>

      {result.questions_to_ask && result.questions_to_ask.length > 0 && (
        <ReportCard title="Questions for the next call" icon={HelpCircle} description="Close the gaps this conversation left open.">
          <ol className="space-y-4">
            {result.questions_to_ask.map((q, i) => (
              <li key={i} className="grid grid-cols-[1.5rem_1fr] gap-2">
                <span className="flex size-6 items-center justify-center rounded-full bg-muted text-caption text-foreground tabular">{i + 1}</span>
                <div>
                  <p className="text-body text-foreground">&ldquo;{q.question}&rdquo;</p>
                  <p className="mt-0.5 text-meta text-muted-foreground">{q.why}</p>
                </div>
              </li>
            ))}
          </ol>
        </ReportCard>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Follow-up

function NextStepList({ steps, compact = false }: { steps: R["next_steps"]; compact?: boolean }) {
  return (
    <ol className="space-y-4">
      {steps.map((s, i) => (
        <li key={i} className="grid grid-cols-[1.5rem_1fr] gap-2">
          <span className="flex size-6 items-center justify-center rounded-full bg-muted text-caption text-foreground tabular">{i + 1}</span>
          <div className="min-w-0">
            <p className="text-body text-foreground">{s.action}</p>
            {!compact && <p className="mt-0.5 text-meta text-muted-foreground">{s.rationale}</p>}
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <Badge variant="neutral">Owner: {ownerCopy[s.owner]}</Badge>
              {s.timing && (
                <Badge variant="outline">
                  <CalendarClock className="size-3" aria-hidden="true" />
                  {s.timing}
                </Badge>
              )}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function FollowUpPanel({ data }: { data: ReportData }) {
  const { result, health } = data;
  async function copyEmail() {
    const { subject, body } = result.follow_up_email;
    try {
      await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
      toast.success("Follow-up email copied");
    } catch {
      toast.error("Couldn't copy. Select the text and copy it manually.");
    }
  }
  return (
    <div className="grid items-start gap-4 lg:grid-cols-5">
      <div className="space-y-4 lg:col-span-2">
        <ReportCard title="Next steps" icon={ListChecks}>
          {result.next_steps.length ? <NextStepList steps={result.next_steps} /> : <p className="text-body text-muted-foreground">No clear next steps came out of this conversation.</p>}
        </ReportCard>
        <CrmNotesCard result={result} health={health} />
      </div>
      <ReportCard
        title="Follow-up email"
        icon={Mail}
        description="Review before sending. It only references what was discussed."
        className="lg:col-span-3"
        action={
          <Button variant="secondary" size="sm" onClick={copyEmail}>
            <Copy data-icon="inline-start" />
            Copy
          </Button>
        }
      >
        <div className="rounded-control border">
          <p className="border-b px-4 py-2.5 text-body">
            <span className="text-muted-foreground">Subject: </span>
            <span className="text-label text-foreground">{result.follow_up_email.subject}</span>
          </p>
          <p className="px-4 py-4 text-prose whitespace-pre-line text-foreground">{result.follow_up_email.body}</p>
        </div>
      </ReportCard>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Transcript

const roleStyle: Record<SpeakerRole, { dot: string; label: string }> = {
  customer: { dot: "bg-chart-customer", label: "Customer" },
  rep: { dot: "bg-chart-rep", label: "Rep" },
  other: { dot: "bg-muted-foreground/50", label: "" },
};

export function TranscriptPanel({
  result,
  turns,
  highlighted,
  registerTurn,
}: {
  result: R;
  turns: Turn[];
  highlighted: string | null;
  registerTurn: (id: string, el: HTMLLIElement | null) => void;
}) {
  const [query, setQuery] = useState("");
  const roleOf = useMemo(() => roleLookup(result.speakers ?? []), [result.speakers]);
  const q = query.trim().toLowerCase();
  const visible = q ? turns.filter((t) => t.text.toLowerCase().includes(q) || t.speaker.toLowerCase().includes(q)) : turns;

  return (
    <ReportCard
      title="Transcript"
      icon={MessagesSquare}
      description={`${turns.length} turns${result.metrics ? ` · ~${result.metrics.estimated_minutes} min` : ""}. Quotes anywhere in the report link here.`}
      bodyClassName="p-0 pt-4"
    >
      <div className="px-5 pb-4">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search the transcript"
            aria-label="Search the transcript"
            className="pl-9"
          />
        </div>
        {q && (
          <p className="mt-2 text-meta text-muted-foreground" aria-live="polite">
            {visible.length} of {turns.length} turns match
          </p>
        )}
      </div>
      <ol className="max-h-[40rem] divide-y overflow-y-auto border-t">
        {visible.map((t) => {
          const role = roleStyle[roleOf(t.speaker)];
          return (
            <li
              key={t.id}
              ref={(el) => registerTurn(t.id, el)}
              tabIndex={-1}
              className={cn(
                "grid grid-cols-[3rem_1fr] gap-3 px-5 py-3 transition-colors duration-150 outline-hidden",
                highlighted === t.id && "bg-brand-subtle"
              )}
            >
              <span className="pt-0.5 text-mono-meta text-muted-foreground">{t.id}</span>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-label text-foreground">
                  <span className={cn("size-2 rounded-full", role.dot)} aria-hidden="true" />
                  {t.speaker}
                  {role.label && role.label.toLowerCase() !== t.speaker.toLowerCase() && (
                    <span className="text-meta text-muted-foreground">· {role.label}</span>
                  )}
                </p>
                <p className="mt-0.5 text-body text-foreground">{t.text}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </ReportCard>
  );
}
