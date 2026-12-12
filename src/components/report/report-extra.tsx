"use client";

import { useRef, useState, useTransition } from "react";
import {
  ArrowUp,
  CheckCircle2,
  CircleDashed,
  CircleHelp,
  ClipboardList,
  Compass,
  Copy,
  Eye,
  Lightbulb,
  Loader2,
  MessageSquareText,
  Sparkles,
  Target,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";

import { askAboutAnalysis } from "@/app/actions/ask";
import { EvidenceQuote } from "@/components/report/evidence-quote";
import { ReportCard, Unavailable, useReportNav } from "@/components/report/report-ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { domainPlaybooks } from "@/config/domains";
import type { AnalysisResult, Evidence } from "@/lib/ai/schema";
import type { DealHealth } from "@/lib/insights";
import { cn } from "@/lib/utils";

type R = AnalysisResult;

const outlookCopy = {
  strong: { label: "Strong", variant: "success" },
  promising: { label: "Promising", variant: "brand" },
  uncertain: { label: "Uncertain", variant: "warning" },
  at_risk: { label: "At risk", variant: "danger" },
} as const;
const ownerCopy = { rep: "You", manager: "Manager", customer: "Customer", both: "Both" } as const;

// ---------------------------------------------------------------------------
// Deal brief (lead strategist)

export function DealBriefCard({ result, className }: { result: R; className?: string }) {
  const b = result.brief!;
  const o = outlookCopy[b.outlook.label];
  return (
    <ReportCard
      title="Deal brief"
      icon={Sparkles}
      description="Written by the lead strategist from the specialist agents' verified findings."
      action={<Badge variant={o.variant}>Outlook: {o.label}</Badge>}
      className={className}
    >
      <p className="text-heading text-foreground">{b.headline}</p>
      <p className="prose-measure mt-2 text-body text-muted-foreground">{b.outlook.rationale}</p>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <section>
          <h4 className="text-label text-foreground">What happened</h4>
          <p className="mt-1 text-body text-muted-foreground">{result.summary}</p>
          <h4 className="mt-4 text-label text-foreground">How to win from here</h4>
          <p className="mt-1 text-body text-muted-foreground">{b.strategy}</p>
        </section>
        <section>
          <h4 className="text-label text-foreground">Top priorities</h4>
          <ol className="mt-2 space-y-3">
            {b.priorities.map((p, i) => (
              <li key={i} className="grid grid-cols-[1.5rem_1fr] gap-2">
                <span className="flex size-6 items-center justify-center rounded-full bg-foreground text-caption text-background tabular">{i + 1}</span>
                <div className="min-w-0">
                  <p className="text-body text-foreground">{p.action}</p>
                  <p className="mt-0.5 text-meta text-muted-foreground">{p.why}</p>
                  <p className="mt-1 text-caption text-muted-foreground">
                    {ownerCopy[p.owner]}
                    {p.timing && ` · ${p.timing}`}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {b.watch_outs.length > 0 && (
        <div className="mt-5 rounded-control border border-warning/30 bg-warning-subtle px-4 py-3">
          <h4 className="flex items-center gap-1.5 text-label text-foreground">
            <Eye className="size-4 text-warning" aria-hidden="true" />
            Watch out for
          </h4>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-body text-foreground marker:text-warning">
            {b.watch_outs.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}
    </ReportCard>
  );
}

// ---------------------------------------------------------------------------
// Discovery (domain playbook)

const coverageCopy = {
  covered: { label: "Covered", variant: "success", icon: CheckCircle2, bar: "bg-success" },
  partial: { label: "Partial", variant: "warning", icon: CircleDashed, bar: "bg-warning" },
  missing: { label: "Missing", variant: "neutral", icon: CircleHelp, bar: "bg-muted-foreground/30" },
} as const;

export function DiscoveryPanel({ result, failed }: { result: R; failed: boolean }) {
  const { showTurn } = useReportNav();
  const d = result.domain;
  if (!d) {
    return (
      <Unavailable icon={Compass} title={failed ? "Discovery coverage couldn't be generated" : "Not available for this report"}>
        {failed
          ? "The domain specialist didn't finish for this conversation. The rest of the report is complete."
          : "Domain playbooks were added after this conversation was analyzed. New analyses include them."}
      </Unavailable>
    );
  }
  const playbook = domainPlaybooks[d.domain];
  const Icon = playbook.icon;
  const counts = { covered: 0, partial: 0, missing: 0 };
  for (const c of d.coverage) counts[c.status]++;
  const score = Math.round(((counts.covered + counts.partial * 0.5) / Math.max(1, d.coverage.length)) * 100);

  return (
    <div className="space-y-6">
      <ReportCard>
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-muted" aria-hidden="true">
              <Icon className="size-5 text-foreground" />
            </span>
            <div>
              <p className="text-meta text-muted-foreground">Domain playbook</p>
              <h3 className="text-heading text-foreground">{playbook.label}</h3>
              <p className="mt-0.5 max-w-xl text-meta text-muted-foreground">{d.domain_rationale}</p>
            </div>
          </div>
          <div className="min-w-56">
            <p className="flex items-baseline justify-between gap-3">
              <span className="text-meta text-muted-foreground">Discovery coverage</span>
              <span className="text-title text-foreground tabular">{score}%</span>
            </p>
            <div className="mt-2 flex h-2 gap-0.5" aria-hidden="true">
              {d.coverage.map((c) => (
                <span key={c.topic_id} className={cn("flex-1 rounded-full", coverageCopy[c.status].bar)} />
              ))}
            </div>
            <p className="mt-1.5 text-caption text-muted-foreground">
              {counts.covered} covered · {counts.partial} partial · {counts.missing} missing
            </p>
          </div>
        </div>
      </ReportCard>

      <div className="grid gap-4 lg:grid-cols-2">
        {d.coverage.map((c) => {
          const topic = playbook.topics.find((t) => t.id === c.topic_id);
          const st = coverageCopy[c.status];
          return (
            <article key={c.topic_id} className="flex flex-col rounded-card border bg-card shadow-card p-5">
              <header className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h4 className="text-subheading text-foreground">{topic?.label ?? c.topic_id}</h4>
                  {topic && <p className="mt-0.5 text-meta text-muted-foreground">{topic.why}</p>}
                </div>
                <Badge variant={st.variant}>
                  <st.icon className="size-3" aria-hidden="true" />
                  {st.label}
                </Badge>
              </header>
              <p className="mt-3 text-body text-foreground">{c.summary}</p>
              {c.evidence.length > 0 && (
                <div className="mt-3 space-y-2">
                  {c.evidence.map((e, i) => (
                    <EvidenceQuote key={i} speaker={e.speaker} turnId={e.turn_id} quote={e.quote} onSelect={() => showTurn(e.turn_id)} />
                  ))}
                </div>
              )}
              {c.suggested_question && c.status !== "covered" && (
                <p className="mt-auto flex gap-2 pt-4 text-body text-foreground">
                  <CircleHelp className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span>
                    <span className="text-label">Ask next: </span>
                    {c.suggested_question}
                  </span>
                </p>
              )}
            </article>
          );
        })}
      </div>

      {d.talking_points.length > 0 && (
        <ReportCard title="Talking points for the next conversation" icon={Lightbulb} description={`Specific to ${playbook.label.toLowerCase()}.`}>
          <ul className="space-y-4">
            {d.talking_points.map((t, i) => (
              <li key={i} className="flex gap-3">
                <Target className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div>
                  <p className="text-body text-foreground">{t.point}</p>
                  <p className="mt-0.5 text-meta text-muted-foreground">{t.why}</p>
                </div>
              </li>
            ))}
          </ul>
        </ReportCard>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// CRM notes (copy-ready fields)

const stageCopy = {
  discovery: "Discovery",
  qualification: "Qualification",
  solution: "Solution design",
  proposal: "Proposal",
  negotiation: "Negotiation",
  closing: "Closing",
} as const;

export function CrmNotesCard({ result, health }: { result: R; health: DealHealth | null }) {
  const b = result.brief;
  const rows: [string, string][] = [
    ["Stage", b ? stageCopy[b.crm.stage] : ""],
    ["Next step", b?.crm.next_step || result.next_steps[0]?.action || ""],
    ["Decision timeframe", b?.crm.close_timeframe ?? ""],
    ["Budget", b?.crm.budget ?? ""],
    ["Decision maker", b?.crm.decision_maker ?? ""],
    ["Competition", b?.crm.competition || result.competitor_mentions.map((c) => c.competitor).join(", ")],
    ["Customer interest", `${result.interest.score}/100`],
    ["Deal health", health ? `${health.score}/100` : ""],
    ["Outlook", b ? outlookCopy[b.outlook.label].label : ""],
  ].filter(([, v]) => v) as [string, string][];
  const text = [`${result.summary}`, "", ...rows.map(([k, v]) => `${k}: ${v}`)].join("\n");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("CRM notes copied");
    } catch {
      toast.error("Couldn't copy. Select the text and copy it manually.");
    }
  }

  return (
    <ReportCard
      title="CRM notes"
      icon={ClipboardList}
      description="Fields ready to paste into your CRM."
      action={
        <Button variant="secondary" size="sm" onClick={copy}>
          <Copy data-icon="inline-start" />
          Copy
        </Button>
      }
    >
      <dl className="divide-y rounded-control border">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[9rem_minmax(0,1fr)] gap-3 px-4 py-2.5">
            <dt className="text-meta text-muted-foreground">{k}</dt>
            <dd className="text-body text-foreground">{v}</dd>
          </div>
        ))}
      </dl>
    </ReportCard>
  );
}

// ---------------------------------------------------------------------------
// Ask about this call

type ChatEntry = { question: string; answer?: string; citations?: Evidence[]; followUps?: string[]; error?: string };

function starterQuestions(r: R): string[] {
  const qs: string[] = [];
  const openObjection = r.objections.find((o) => o.status !== "resolved");
  if (openObjection) qs.push(`How should I handle "${openObjection.title}"?`);
  if (r.customer_questions?.some((q) => q.status !== "answered")) qs.push("Draft answers to the customer's open questions");
  const dm = r.stakeholders?.find((s) => s.buying_role === "decision_maker");
  qs.push(dm ? `What does ${dm.name} care about, and how do I win them over?` : "Who makes the final decision?");
  qs.push("What are the biggest risks in this deal?");
  return qs.slice(0, 4);
}

export function AskPanel({ analysisId, result, isSample }: { analysisId: string; result: R; isSample: boolean }) {
  const { showTurn } = useReportNav();
  const [chat, setChat] = useState<ChatEntry[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, start] = useTransition();
  const endRef = useRef<HTMLDivElement>(null);

  function ask(question: string) {
    const q = question.trim();
    if (q.length < 3 || pending) return;
    const history = chat.filter((c) => c.answer).map((c) => ({ question: c.question, answer: c.answer! }));
    setChat((c) => [...c, { question: q }]);
    setDraft("");
    start(async () => {
      const res = await askAboutAnalysis(analysisId, q, history);
      setChat((c) => {
        const next = [...c];
        const last = next[next.length - 1];
        next[next.length - 1] =
          res.status === "ok" ? { ...last, answer: res.answer, citations: res.citations, followUps: res.followUps } : { ...last, error: res.message };
        return next;
      });
      requestAnimationFrame(() => endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
    });
  }

  return (
    <ReportCard
      title="Ask about this call"
      icon={MessageSquareText}
      description="Answers come from this conversation only, with the turns that support them. Nothing you ask is saved."
    >
      {isSample && (
        <p className="mb-4 flex items-center gap-2 rounded-control bg-muted px-3.5 py-2.5 text-meta text-muted-foreground">
          <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
          Ask works on your own analyses. In preview, questions about sample reports aren&apos;t sent.
        </p>
      )}

      {chat.length === 0 ? (
        <div>
          <p className="text-meta text-muted-foreground">Try one of these:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {starterQuestions(result).map((q) => (
              <Button key={q} variant="secondary" size="sm" onClick={() => ask(q)} disabled={pending} className="h-auto min-h-7.5 py-1.5 whitespace-normal text-left">
                {q}
              </Button>
            ))}
          </div>
        </div>
      ) : (
        <ol className="space-y-5" aria-live="polite">
          {chat.map((c, i) => (
            <li key={i} className="space-y-2">
              <p className="ml-auto w-fit max-w-[85%] rounded-card bg-foreground px-3.5 py-2 text-body text-background">{c.question}</p>
              {c.answer ? (
                <div className="max-w-[92%] rounded-card border bg-background px-4 py-3">
                  <p className="text-body whitespace-pre-line text-foreground">{c.answer}</p>
                  {c.citations && c.citations.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {c.citations.map((e, j) => (
                        <EvidenceQuote key={j} speaker={e.speaker} turnId={e.turn_id} quote={e.quote} onSelect={() => showTurn(e.turn_id)} />
                      ))}
                    </div>
                  )}
                  {c.followUps && c.followUps.length > 0 && i === chat.length - 1 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {c.followUps.map((f) => (
                        <Button key={f} variant="secondary" size="sm" onClick={() => ask(f)} disabled={pending} className="h-auto min-h-7.5 py-1.5 whitespace-normal text-left">
                          {f}
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              ) : c.error ? (
                <p className="flex max-w-[92%] items-center gap-2 rounded-card border border-destructive/30 bg-destructive-subtle px-4 py-3 text-body text-foreground">
                  <TriangleAlert className="size-4 shrink-0 text-destructive-text" aria-hidden="true" />
                  {c.error}
                </p>
              ) : (
                <p className="flex items-center gap-2 text-meta text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Reading the conversation…
                </p>
              )}
            </li>
          ))}
          <div ref={endRef} />
        </ol>
      )}

      <form
        className="mt-5 flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          ask(draft);
        }}
      >
        <label htmlFor="ask-input" className="sr-only">
          Your question
        </label>
        <Textarea
          id="ask-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              ask(draft);
            }
          }}
          maxLength={500}
          rows={1}
          placeholder="Ask anything about this conversation…"
          className="min-h-10 resize-none"
          disabled={pending}
        />
        <Button type="submit" size="icon-lg" aria-label="Send question" disabled={pending || draft.trim().length < 3} loading={pending}>
          {!pending && <ArrowUp />}
        </Button>
      </form>
    </ReportCard>
  );
}
