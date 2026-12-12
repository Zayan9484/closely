"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, CircleCheck, Copy, Info, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { FindingCard } from "@/components/report/finding-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AnalysisResult, Finding } from "@/lib/ai/schema";
import type { Turn } from "@/lib/ai/preprocess";
import { cn } from "@/lib/utils";

type Props = {
  result: AnalysisResult;
  turns: Turn[];
};

const confidenceLabel = { high: "High confidence", medium: "Medium confidence", low: "Low confidence" } as const;
const strengthVariant = { strong: "success", moderate: "neutral", weak: "outline" } as const;
const statusCopy = {
  resolved: { label: "Resolved", variant: "success" },
  partially_resolved: { label: "Partially resolved", variant: "warning" },
  unresolved: { label: "Unresolved", variant: "danger" },
} as const;
const ownerCopy = { rep: "You", customer: "Customer", both: "Both" } as const;
const sentimentCopy = { positive: "Positive", neutral: "Neutral", negative: "Negative" } as const;

function Section({
  id,
  title,
  count,
  children,
}: {
  id: string;
  title: string;
  count?: number;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20 space-y-3">
      <h2 id={`${id}-title`} className="flex items-center gap-2 text-section-title text-foreground">
        {title}
        {count !== undefined && <span className="text-body font-normal text-muted-foreground tabular">{count}</span>}
      </h2>
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-dashed px-5 py-4 text-body text-muted-foreground">{children}</p>;
}

export function ReportView({ result, turns }: Props) {
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const turnRefs = useRef(new Map<string, HTMLLIElement>());
  const pendingScroll = useRef<string | null>(null);

  const scrollToTurn = useCallback((turnId: string) => {
    const el = turnRefs.current.get(turnId);
    if (!el) return false;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.focus({ preventScroll: true });
    return true;
  }, []);

  const showTurn = useCallback(
    (turnId: string) => {
      setHighlighted(turnId);
      if (transcriptOpen && scrollToTurn(turnId)) return;
      pendingScroll.current = turnId;
      setTranscriptOpen(true);
    },
    [transcriptOpen, scrollToTurn]
  );

  // After the transcript expands, scroll to the turn that was requested.
  useEffect(() => {
    if (transcriptOpen && pendingScroll.current) {
      const id = pendingScroll.current;
      pendingScroll.current = null;
      requestAnimationFrame(() => scrollToTurn(id));
    }
  }, [transcriptOpen, scrollToTurn]);

  const findingProps = (f: Finding) => ({
    title: f.title,
    basis: f.basis,
    explanation: f.explanation,
    meta: confidenceLabel[f.confidence],
    evidence: f.evidence.map((e) => ({ turnId: e.turn_id, speaker: e.speaker, quote: e.quote, verified: true })),
    onSelectEvidence: showTurn,
  });

  async function copyEmail() {
    const { subject, body } = result.follow_up_email;
    try {
      await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
      toast.success("Follow-up email copied");
    } catch {
      toast.error("Couldn't copy. Select the text and copy it manually.");
    }
  }

  const needsAndPains = [...result.pain_points, ...result.customer_needs];
  const quality = result.data_quality;
  const { meta } = result;

  return (
    <div className="space-y-10">
      {(quality.transcript_quality !== "good" || !quality.speaker_labels_detected) && (
        <Alert variant={quality.transcript_quality === "poor" ? "warning" : "default"}>
          <TriangleAlert aria-hidden="true" />
          <AlertTitle>
            {quality.transcript_quality === "poor"
              ? "This transcript couldn't be analyzed reliably"
              : quality.transcript_quality === "partial"
                ? "This transcript looks incomplete"
                : "No speaker labels detected"}
          </AlertTitle>
          <AlertDescription>
            {quality.notes && <p>{quality.notes}</p>}
            {!quality.speaker_labels_detected && (
              <p>Without labels like &ldquo;Customer:&rdquo; and &ldquo;Rep:&rdquo;, findings may attribute statements less accurately.</p>
            )}
          </AlertDescription>
        </Alert>
      )}

      <Section id="summary" title="Summary">
        <div className="rounded-xl border bg-card p-5">
          <p className="prose-measure text-body-lg text-pretty text-foreground">{result.summary}</p>
          <p className="prose-measure mt-3 text-body text-pretty text-muted-foreground">
            <span className="font-semibold text-foreground">Interest: </span>
            {result.interest.rationale}
          </p>
          {result.interest.evidence.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {result.interest.evidence.map((e, i) => (
                <button
                  key={`${e.turn_id}-${i}`}
                  type="button"
                  onClick={() => showTurn(e.turn_id)}
                  className="rounded-md border bg-muted/50 px-2 py-1 text-left text-meta text-foreground transition-colors duration-150 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none"
                >
                  <span className="mr-1.5 font-mono text-caption text-subtle-foreground">{e.turn_id}</span>
                  &ldquo;{e.quote}&rdquo;
                </button>
              ))}
            </div>
          )}
        </div>
      </Section>

      <Section id="next-steps" title="Next steps" count={result.next_steps.length}>
        {result.next_steps.length ? (
          <ol className="divide-y rounded-xl border bg-card">
            {result.next_steps.map((s, i) => (
              <li key={i} className="flex gap-4 p-5">
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border text-caption text-muted-foreground tabular">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-card-title text-foreground">{s.action}</p>
                  </div>
                  <p className="mt-1 text-body text-muted-foreground">{s.rationale}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge variant="neutral">Owner: {ownerCopy[s.owner]}</Badge>
                    {s.timing && <Badge variant="outline">{s.timing}</Badge>}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <Empty>No clear next steps came out of this conversation.</Empty>
        )}
      </Section>

      <Section id="buying-signals" title="Buying signals" count={result.buying_signals.length}>
        {result.buying_signals.length ? (
          <div className="grid gap-3">
            {result.buying_signals.map((f, i) => (
              <FindingCard
                key={i}
                {...findingProps(f)}
                badges={<Badge variant={strengthVariant[f.strength]}>{f.strength[0].toUpperCase() + f.strength.slice(1)}</Badge>}
              />
            ))}
          </div>
        ) : (
          <Empty>No buying signals were found.</Empty>
        )}
      </Section>

      <Section id="objections" title="Objections" count={result.objections.length}>
        {result.objections.length ? (
          <div className="grid gap-3">
            {result.objections.map((f, i) => (
              <FindingCard
                key={i}
                {...findingProps(f)}
                badges={<Badge variant={statusCopy[f.status].variant}>{statusCopy[f.status].label}</Badge>}
              >
                <p className="prose-measure mt-3 text-body text-pretty text-foreground">
                  <span className="font-semibold">Suggested response: </span>
                  {f.suggested_response}
                </p>
              </FindingCard>
            ))}
          </div>
        ) : (
          <Empty>No objections were raised.</Empty>
        )}
      </Section>

      <Section id="pain-points" title="Pain points & needs" count={needsAndPains.length}>
        {needsAndPains.length ? (
          <div className="grid gap-3">
            {result.pain_points.map((f, i) => (
              <FindingCard key={`p${i}`} {...findingProps(f)} badges={<Badge variant="neutral">Pain point</Badge>} />
            ))}
            {result.customer_needs.map((f, i) => (
              <FindingCard key={`n${i}`} {...findingProps(f)} badges={<Badge variant="neutral">Need</Badge>} />
            ))}
          </div>
        ) : (
          <Empty>No pain points or needs were identified.</Empty>
        )}
      </Section>

      <Section id="missed-opportunities" title="Missed opportunities" count={result.missed_opportunities.length}>
        {result.missed_opportunities.length ? (
          <div className="grid gap-3">
            {result.missed_opportunities.map((f, i) => (
              <FindingCard key={i} {...findingProps(f)}>
                <p className="prose-measure mt-3 text-body text-pretty text-foreground">
                  <span className="font-semibold">Recommendation: </span>
                  {f.recommendation}
                </p>
              </FindingCard>
            ))}
          </div>
        ) : (
          <Empty>No missed opportunities were found.</Empty>
        )}
      </Section>

      <Section id="competitors" title="Competitor mentions" count={result.competitor_mentions.length}>
        {result.competitor_mentions.length ? (
          <div className="grid gap-3">
            {result.competitor_mentions.map((c, i) => (
              <FindingCard
                key={i}
                title={c.competitor}
                basis="stated"
                explanation={c.context}
                badges={<Badge variant="neutral">{sentimentCopy[c.sentiment]} sentiment</Badge>}
                evidence={c.evidence.map((e) => ({ turnId: e.turn_id, speaker: e.speaker, quote: e.quote, verified: true }))}
                onSelectEvidence={showTurn}
              />
            ))}
          </div>
        ) : (
          <Empty>No competitors were mentioned.</Empty>
        )}
      </Section>

      <Section id="rep-performance" title="Rep performance">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            <h3 className="text-card-title text-foreground">Strengths</h3>
            {result.rep_performance.strengths.length ? (
              result.rep_performance.strengths.map((f, i) => <FindingCard key={i} {...findingProps(f)} />)
            ) : (
              <Empty>No specific strengths were identified.</Empty>
            )}
          </div>
          <div className="space-y-3">
            <h3 className="text-card-title text-foreground">To improve</h3>
            {result.rep_performance.improvements.length ? (
              result.rep_performance.improvements.map((f, i) => <FindingCard key={i} {...findingProps(f)} />)
            ) : (
              <Empty>No specific improvements were identified.</Empty>
            )}
          </div>
        </div>
      </Section>

      <Section id="follow-up" title="Follow-up email">
        <div className="rounded-xl border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3">
            <p className="min-w-0 text-body">
              <span className="text-muted-foreground">Subject: </span>
              <span className="font-semibold text-foreground">{result.follow_up_email.subject}</span>
            </p>
            <Button variant="outline" size="sm" onClick={copyEmail}>
              <Copy data-icon="inline-start" />
              Copy email
            </Button>
          </div>
          <p className="prose-measure px-5 py-4 text-body whitespace-pre-line text-foreground">{result.follow_up_email.body}</p>
        </div>
        <p className="text-meta text-muted-foreground">Review before sending. It only references what was discussed.</p>
      </Section>

      <Section id="transcript" title="Transcript">
        <div className="rounded-xl border bg-card">
          <button
            type="button"
            onClick={() => setTranscriptOpen((o) => !o)}
            aria-expanded={transcriptOpen}
            aria-controls="transcript-turns"
            className="flex w-full items-center justify-between gap-3 rounded-xl px-5 py-4 text-left text-body text-foreground transition-colors duration-150 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none"
          >
            <span>
              {transcriptOpen ? "Hide" : "Show"} transcript{" "}
              <span className="text-muted-foreground tabular">· {turns.length} turns</span>
            </span>
            <ChevronDown
              className={cn("size-4 text-muted-foreground transition-transform duration-150", transcriptOpen && "rotate-180")}
              aria-hidden="true"
            />
          </button>
          {transcriptOpen && (
            <ol id="transcript-turns" className="max-h-[32rem] divide-y overflow-y-auto border-t">
              {turns.map((t) => (
                <li
                  key={t.id}
                  ref={(el) => {
                    if (el) turnRefs.current.set(t.id, el);
                    else turnRefs.current.delete(t.id);
                  }}
                  tabIndex={-1}
                  className={cn(
                    "grid grid-cols-[3rem_1fr] gap-3 px-5 py-3 transition-colors duration-150 outline-none",
                    highlighted === t.id && "bg-brand-subtle"
                  )}
                >
                  <span className="pt-0.5 font-mono text-caption text-subtle-foreground">{t.id}</span>
                  <p className="text-body text-foreground">
                    <span className="font-semibold">{t.speaker}: </span>
                    {t.text}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </div>
      </Section>

      <footer className="flex flex-col gap-2 border-t pt-6 text-meta text-muted-foreground sm:flex-row sm:items-start sm:justify-between">
        <p className="flex gap-2">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          AI-generated. Quotes are checked against your transcript; &lsquo;Inferred&rsquo; findings are interpretations.
        </p>
        <p className="flex shrink-0 items-center gap-1.5 tabular">
          <CircleCheck className="size-4" aria-hidden="true" />
          {meta.quotes_verified} of {meta.quotes_total} quotes verified
          {meta.findings_downgraded > 0 && ` · ${meta.findings_downgraded} downgraded to Inferred`}
        </p>
      </footer>
    </div>
  );
}
