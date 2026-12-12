import Image from "next/image";
import { AlertTriangle, ArrowRight, Check, CircleDollarSign, ClipboardCheck, GraduationCap, Mail, ShieldAlert, Swords, TrendingUp } from "lucide-react";

import { FloatCard, IconTile } from "@/components/marketing/mock";
import { Eyebrow } from "@/components/marketing/section-heading";
import { ScoreRing, TalkShareBar } from "@/components/report/charts";
import { EvidenceQuote } from "@/components/report/evidence-quote";
import { healthCopy } from "@/components/report/health-copy";
import { SyntheticBadge } from "@/components/shared/synthetic-badge";
import { Dot, type DotTone } from "@/components/ui/dot";
import { getPreviewReport } from "@/lib/data/preview-reports";
import { dealHealth } from "@/lib/insights";
import { cn } from "@/lib/utils";

import callPhoto from "../../../public/images/landing-video-call.jpg";

type Block = {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  points: string[];
  visual: React.ReactNode;
  tint: string;
};

/** Text half of a feature block. */
function Copy({ block }: { block: Block }) {
  return (
    <div className="max-w-xl">
      <Eyebrow>{block.eyebrow}</Eyebrow>
      <h2 className="mt-4 text-headline text-foreground">{block.title}</h2>
      <p className="mt-4 text-lead text-muted-foreground">{block.body}</p>
      <ul className="mt-7 space-y-3">
        {block.points.map((p) => (
          <li key={p} className="flex gap-3 text-prose text-foreground">
            <span className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-brand-text ring-1 ring-brand-muted" aria-hidden="true">
              <Check className="size-3" strokeWidth={3} />
            </span>
            {p}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Tinted stage the product fragments sit on. */
function Stage({ tint, children, className }: { tint: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden rounded-panel border p-5 sm:p-8", tint, className)}>
      <div className="pointer-events-none absolute inset-0 bg-dots opacity-60 mask-fade-radial" aria-hidden="true" />
      <div className="relative">{children}</div>
    </div>
  );
}

/** Call-score skill labels (charts.tsx is a client module, so its copy can't be read here). */
const DIMENSION_LABELS = {
  discovery: "Discovery",
  active_listening: "Active listening",
  value_communication: "Value communication",
  objection_handling: "Objection handling",
  next_steps: "Next steps",
} as const;

const severityTone: Record<string, DotTone> = { high: "danger", medium: "warning", low: "neutral" };
const statusCopy: Record<string, { label: string; tone: DotTone }> = {
  confirmed: { label: "Confirmed", tone: "success" },
  partial: { label: "Partial", tone: "warning" },
  unknown: { label: "Unknown", tone: "neutral" },
};

export function FeatureBlocks() {
  const report = getPreviewReport("cloud-migration-discovery");
  if (!report) return null;
  const r = report.result;
  const health = dealHealth(r);
  const signal = r.buying_signals[1] ?? r.buying_signals[0];
  const objection = r.objections[0];
  const competitor = r.competitor_mentions?.[0];
  const missed = r.missed_opportunities[0];

  const blocks: Block[] = [
    {
      id: "insights",
      eyebrow: "Deal insights",
      title: "See what the buyer actually meant",
      body: "Every call is read for the moments that move revenue, and each one comes back with the customer's own words.",
      points: [
        "Buying signals, pain points and objections, with how each was handled",
        "Competitors named on the call, in the buyer's words",
        "Revenue the conversation pointed to that nobody pursued",
      ],
      tint: "bg-gradient-to-br from-brand-subtle via-card to-indigo-subtle",
      visual: (
        <div className="space-y-3">
          {signal && (
            <FloatCard>
              <div className="flex items-center gap-2.5">
                <IconTile icon={TrendingUp} tone="success" size="sm" />
                <p className="text-label text-foreground">Buying signal</p>
                <SyntheticBadge className="ml-auto" />
              </div>
              <p className="mt-3 text-subheading text-foreground">{signal.title}</p>
              {signal.evidence[0] && <EvidenceQuote className="mt-2.5" speaker="Customer" turnId={signal.evidence[0].turn_id} quote={signal.evidence[0].quote} />}
            </FloatCard>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {objection && (
              <FloatCard>
                <div className="flex items-center gap-2">
                  <IconTile icon={ShieldAlert} tone="warning" size="sm" />
                  <p className="text-label text-foreground">Objection</p>
                </div>
                <p className="mt-2.5 text-subheading text-foreground">{objection.title}</p>
                <p className="mt-1 text-caption text-warning">Partly handled</p>
              </FloatCard>
            )}
            {competitor && (
              <FloatCard>
                <div className="flex items-center gap-2">
                  <IconTile icon={Swords} tone="indigo" size="sm" />
                  <p className="text-label text-foreground">Competitor</p>
                </div>
                <p className="mt-2.5 text-subheading text-foreground">{competitor.competitor}</p>
                <p className="mt-1 line-clamp-2 text-caption text-muted-foreground">{competitor.context}</p>
              </FloatCard>
            )}
          </div>
          {missed && (
            <FloatCard className="flex items-start gap-3">
              <IconTile icon={CircleDollarSign} tone="danger" size="sm" />
              <div className="min-w-0">
                <p className="text-label text-foreground">Missed opportunity</p>
                <p className="mt-1 text-meta text-muted-foreground">{missed.title}</p>
              </div>
            </FloatCard>
          )}
        </div>
      ),
    },
    {
      id: "qualification",
      eyebrow: "Qualification",
      title: "Know exactly where the deal stands",
      body: "A transparent deal health score, BANT status and the risks that could stall it, so pipeline reviews start from facts.",
      points: [
        "Deal health from interest, qualification, outcome and risk",
        "Budget, authority, need and timeline marked confirmed, partial or unknown",
        "Risks ranked by severity, each with a way to reduce it",
      ],
      tint: "bg-gradient-to-br from-indigo-subtle via-card to-sky-subtle",
      visual: (
        <div className="grid gap-3 sm:grid-cols-[11rem_minmax(0,1fr)]">
          {health && (
            <FloatCard className="flex flex-col items-center justify-center py-6 text-center">
              <div className="relative">
                <ScoreRing value={health.score} size={104} />
                <span className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-metric leading-none text-foreground tabular">{health.score}</span>
                  <span className="mt-1 text-caption text-muted-foreground">of 100</span>
                </span>
              </div>
              <p className="mt-4 text-label text-foreground">Deal health</p>
              <p className={cn("text-caption", healthCopy[health.band].className)}>{healthCopy[health.band].label}</p>
            </FloatCard>
          )}
          <div className="min-w-0 space-y-3">
            {r.qualification && (
              <FloatCard>
                <div className="flex items-center gap-2">
                  <IconTile icon={ClipboardCheck} tone="brand" size="sm" />
                  <p className="text-label text-foreground">BANT</p>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2">
                  {(["budget", "authority", "need", "timeline"] as const).map((k) => {
                    const s = statusCopy[r.qualification![k].status] ?? statusCopy.unknown;
                    return (
                      <div key={k} className="rounded-control bg-muted px-3 py-2">
                        <dt className="text-caption text-muted-foreground capitalize">{k}</dt>
                        <dd className="mt-0.5 inline-flex items-center gap-1.5 text-label text-foreground">
                          <Dot tone={s.tone} />
                          {s.label}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </FloatCard>
            )}
            {r.risks && r.risks.length > 0 && (
              <FloatCard>
                <div className="flex items-center gap-2">
                  <IconTile icon={AlertTriangle} tone="warning" size="sm" />
                  <p className="text-label text-foreground">Deal risks</p>
                </div>
                <ul className="mt-3 space-y-2">
                  {r.risks.slice(0, 3).map((risk) => (
                    <li key={risk.title} className="flex items-center gap-2.5 text-meta text-foreground">
                      <Dot tone={severityTone[risk.severity] ?? "neutral"} />
                      <span className="min-w-0 flex-1 truncate">{risk.title}</span>
                      <span className="text-caption text-muted-foreground capitalize">{risk.severity}</span>
                    </li>
                  ))}
                </ul>
              </FloatCard>
            )}
          </div>
        </div>
      ),
    },
    {
      id: "coaching",
      eyebrow: "Coaching",
      title: "Coach from real moments, not hunches",
      body: "A call score across five sales skills, talk-time balance and the exact turns behind every piece of feedback.",
      points: [
        "Discovery, listening, value, objection handling and next steps, each scored",
        "Talk share checked against the recommended 35–45% range",
        "Questions to ask on the next call",
      ],
      tint: "bg-gradient-to-br from-violet-subtle via-card to-brand-subtle",
      visual: (
        <div className="relative pb-24 sm:pb-6">
          <div className="relative overflow-hidden rounded-card border shadow-card sm:mr-24">
            <Image
              src={callPhoto}
              alt="A seller on a video call with four prospects, seen over their shoulder"
              sizes="(min-width: 1024px) 480px, 100vw"
              placeholder="blur"
              className="aspect-[4/3] h-auto w-full object-cover"
            />
          </div>
          {r.call_score && (
            <FloatCard className="absolute right-0 -bottom-2 w-[min(100%,17rem)]">
              <div className="flex items-center gap-2">
                <IconTile icon={GraduationCap} tone="violet" size="sm" />
                <p className="text-label text-foreground">Call score</p>
                <span className="ml-auto font-display text-heading font-bold text-foreground tabular">{r.call_score.score}</span>
              </div>
              <ul className="mt-3.5 space-y-2.5">
                {(Object.keys(DIMENSION_LABELS) as (keyof typeof DIMENSION_LABELS)[]).map((k) => (
                  <li key={k}>
                    <div className="flex items-baseline justify-between text-caption">
                      <span className="text-foreground">{DIMENSION_LABELS[k]}</span>
                      <span className="text-muted-foreground tabular">{r.call_score!.dimensions[k].score}/10</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-muted">
                      <div className="h-full rounded-full bg-chart-rep" style={{ width: `${r.call_score!.dimensions[k].score * 10}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
              {r.metrics?.talk_share && (
                <div className="mt-4 border-t pt-3">
                  <TalkShareBar share={r.metrics.talk_share} showBenchmark={false} />
                </div>
              )}
            </FloatCard>
          )}
        </div>
      ),
    },
    {
      id: "follow-up",
      eyebrow: "Deal brief & follow-up",
      title: "Act while the deal is still warm",
      body: "A lead AI strategist reads every finding and writes your plan: the top three priorities, next steps and a recap email ready to send.",
      points: [
        "The deal in one sentence, with an honest outlook",
        "Three priorities with an owner and timing",
        "A follow-up email that quotes what the customer asked for",
      ],
      tint: "bg-gradient-to-br from-sky-subtle via-card to-brand-subtle",
      visual: (
        <div className="space-y-3">
          {r.brief && (
            <FloatCard>
              <div className="flex items-center gap-2">
                <IconTile icon={TrendingUp} tone="brand" size="sm" />
                <p className="text-label text-foreground">Deal brief</p>
                <span className="ml-auto rounded-full bg-success-subtle px-2 py-0.5 text-caption text-success capitalize">{r.brief.outlook.label}</span>
              </div>
              <p className="mt-3 text-subheading text-foreground">{r.brief.headline}</p>
              <ol className="mt-3 space-y-2">
                {r.brief.priorities.map((p, i) => (
                  <li key={p.action} className="flex gap-2.5 text-meta text-foreground">
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-ink text-caption text-ink-foreground tabular">{i + 1}</span>
                    <span className="line-clamp-2 min-w-0">
                      {p.action}
                      {p.timing && <span className="text-muted-foreground"> · {p.timing}</span>}
                    </span>
                  </li>
                ))}
              </ol>
            </FloatCard>
          )}
          <FloatCard>
            <div className="flex items-center gap-2">
              <IconTile icon={Mail} tone="indigo" size="sm" />
              <p className="text-label text-foreground">Follow-up email</p>
              <span className="ml-auto inline-flex items-center gap-1 text-caption text-brand-text">
                Copy <ArrowRight className="size-3" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-meta text-muted-foreground">
              Subject: <span className="text-foreground">{r.follow_up_email.subject}</span>
            </p>
            <p className="mt-2 line-clamp-3 text-meta whitespace-pre-line text-foreground">{r.follow_up_email.body}</p>
          </FloatCard>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-24 md:space-y-32">
      {blocks.map((block, i) => (
        <section key={block.id} id={block.id} className="scroll-mt-24">
          <div className="mx-auto grid max-w-[1240px] items-center gap-12 px-5 lg:grid-cols-2 lg:gap-20 lg:px-8">
            <div className={cn(i % 2 === 1 && "lg:order-2")}>
              <Copy block={block} />
            </div>
            <Stage tint={block.tint}>{block.visual}</Stage>
          </div>
        </section>
      ))}
    </div>
  );
}
