"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, Copy, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { EvidenceQuote } from "@/components/report/evidence-quote";
import { FindingCard } from "@/components/report/finding-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DotLabel, type DotTone } from "@/components/ui/dot";
import type { AnalysisResult, Finding } from "@/lib/ai/schema";
import type { Turn } from "@/lib/ai/preprocess";
import { reportSections, type SectionId } from "@/components/report/sections";
import { cn } from "@/lib/utils";

type Props = {
  result: AnalysisResult;
  turns: Turn[];
};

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

const titleOf = (id: SectionId) => reportSections.find((s) => s.id === id)!.title;

/** A report section: 40px rhythm and a hairline divider between sections, no card. */
function Section({ id, count, children }: { id: SectionId; count?: number; children: React.ReactNode }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-20 border-t pt-10 first:border-t-0 first:pt-0 lg:scroll-mt-10"
    >
      <h2 id={`${id}-title`} className="flex items-baseline gap-2 text-heading text-foreground">
        {titleOf(id)}
        {count !== undefined && <span className="text-meta text-muted-foreground tabular">{count}</span>}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-body text-muted-foreground">{children}</p>;
}

/** Findings stacked 24px apart. */
function FindingList({ children }: { children: React.ReactNode }) {
  return <div className="space-y-6">{children}</div>;
}

function Note({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <p className="prose-measure mt-3 text-body text-foreground">
      <span className="text-label">{label}: </span>
      {children}
    </p>
  );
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
    evidence: f.evidence.map((e) => ({ turnId: e.turn_id, speaker: e.speaker, quote: e.quote })),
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

  const needsAndPains = result.pain_points.length + result.customer_needs.length;
  const quality = result.data_quality;
  const { meta } = result;

  return (
    <div>
      {(quality.transcript_quality !== "good" || !quality.speaker_labels_detected) && (
        <Alert variant={quality.transcript_quality === "poor" ? "warning" : "default"} className="mb-10">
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

      <div className="space-y-10">
        <Section id="summary">
          <p className="prose-measure text-prose text-foreground">{result.summary}</p>
          <h3 className="mt-6 text-subheading text-foreground">Why this interest score</h3>
          <p className="prose-measure mt-1 text-prose text-muted-foreground">{result.interest.rationale}</p>
          {result.interest.evidence.length > 0 && (
            <div className="mt-3 space-y-2">
              {result.interest.evidence.map((e, i) => (
                <EvidenceQuote
                  key={`${e.turn_id}-${i}`}
                  speaker={e.speaker}
                  turnId={e.turn_id}
                  quote={e.quote}
                  onSelect={() => showTurn(e.turn_id)}
                />
              ))}
            </div>
          )}
        </Section>

        <Section id="next-steps" count={result.next_steps.length}>
          {result.next_steps.length ? (
            <ol className="space-y-5">
              {result.next_steps.map((s, i) => (
                <li key={i} className="grid grid-cols-[1.25rem_1fr] gap-3">
                  <span className="text-subheading text-muted-foreground tabular">{i + 1}.</span>
                  <div className="min-w-0">
                    <p className="text-subheading text-foreground">{s.action}</p>
                    <p className="prose-measure mt-1 text-body text-muted-foreground">{s.rationale}</p>
                    <p className="mt-1.5 text-meta text-muted-foreground">
                      Owner: {ownerCopy[s.owner]}
                      {s.timing && <> · {s.timing}</>}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <Empty>No clear next steps came out of this conversation.</Empty>
          )}
        </Section>

        <Section id="buying-signals" count={result.buying_signals.length}>
          {result.buying_signals.length ? (
            <FindingList>
              {result.buying_signals.map((f, i) => (
                <FindingCard
                  key={i}
                  {...findingProps(f)}
                  tag={<DotLabel tone={strengthCopy[f.strength].tone}>{strengthCopy[f.strength].label}</DotLabel>}
                />
              ))}
            </FindingList>
          ) : (
            <Empty>No buying signals were found.</Empty>
          )}
        </Section>

        <Section id="objections" count={result.objections.length}>
          {result.objections.length ? (
            <FindingList>
              {result.objections.map((f, i) => (
                <FindingCard
                  key={i}
                  {...findingProps(f)}
                  tag={<DotLabel tone={statusCopy[f.status].tone}>{statusCopy[f.status].label}</DotLabel>}
                >
                  <Note label="Suggested response">{f.suggested_response}</Note>
                </FindingCard>
              ))}
            </FindingList>
          ) : (
            <Empty>No objections were raised.</Empty>
          )}
        </Section>

        <Section id="pain-points" count={needsAndPains}>
          {needsAndPains ? (
            <FindingList>
              {result.pain_points.map((f, i) => (
                <FindingCard key={`p${i}`} {...findingProps(f)} tag={<span>Pain point</span>} />
              ))}
              {result.customer_needs.map((f, i) => (
                <FindingCard key={`n${i}`} {...findingProps(f)} tag={<span>Need</span>} />
              ))}
            </FindingList>
          ) : (
            <Empty>No pain points or needs were identified.</Empty>
          )}
        </Section>

        <Section id="missed-opportunities" count={result.missed_opportunities.length}>
          {result.missed_opportunities.length ? (
            <FindingList>
              {result.missed_opportunities.map((f, i) => (
                <FindingCard key={i} {...findingProps(f)}>
                  <Note label="Recommendation">{f.recommendation}</Note>
                </FindingCard>
              ))}
            </FindingList>
          ) : (
            <Empty>No missed opportunities were found.</Empty>
          )}
        </Section>

        <Section id="competitors" count={result.competitor_mentions.length}>
          {result.competitor_mentions.length ? (
            <FindingList>
              {result.competitor_mentions.map((c, i) => (
                <FindingCard
                  key={i}
                  title={c.competitor}
                  basis="stated"
                  explanation={c.context}
                  meta={`${sentimentCopy[c.sentiment]} sentiment`}
                  evidence={c.evidence.map((e) => ({ turnId: e.turn_id, speaker: e.speaker, quote: e.quote }))}
                  onSelectEvidence={showTurn}
                />
              ))}
            </FindingList>
          ) : (
            <Empty>No competitors were mentioned.</Empty>
          )}
        </Section>

        <Section id="rep-performance">
          <h3 className="text-subheading text-muted-foreground">Strengths</h3>
          <div className="mt-3">
            {result.rep_performance.strengths.length ? (
              <FindingList>
                {result.rep_performance.strengths.map((f, i) => (
                  <FindingCard key={i} {...findingProps(f)} />
                ))}
              </FindingList>
            ) : (
              <Empty>No specific strengths were identified.</Empty>
            )}
          </div>
          <h3 className="mt-8 text-subheading text-muted-foreground">To improve</h3>
          <div className="mt-3">
            {result.rep_performance.improvements.length ? (
              <FindingList>
                {result.rep_performance.improvements.map((f, i) => (
                  <FindingCard key={i} {...findingProps(f)} />
                ))}
              </FindingList>
            ) : (
              <Empty>No specific improvements were identified.</Empty>
            )}
          </div>
        </Section>

        <Section id="follow-up">
          <div className="rounded-card border bg-card">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3">
              <p className="min-w-0 text-body">
                <span className="text-muted-foreground">Subject: </span>
                <span className="text-label text-foreground">{result.follow_up_email.subject}</span>
              </p>
              <Button variant="secondary" size="sm" onClick={copyEmail}>
                <Copy data-icon="inline-start" />
                Copy email
              </Button>
            </div>
            <p className="prose-measure p-5 text-prose whitespace-pre-line text-foreground">{result.follow_up_email.body}</p>
          </div>
          <p className="mt-2 text-meta text-muted-foreground">Review before sending. It only references what was discussed.</p>
        </Section>

        <Section id="transcript">
          <div className="overflow-hidden rounded-card border bg-card">
            <button
              type="button"
              onClick={() => setTranscriptOpen((o) => !o)}
              aria-expanded={transcriptOpen}
              aria-controls="transcript-turns"
              className="flex h-12 w-full items-center justify-between gap-3 px-5 text-left text-body text-foreground transition-colors duration-150 ease-out outline-none hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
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
                    <span className="pt-0.5 text-mono-meta text-muted-foreground">{t.id}</span>
                    <p className="text-body text-foreground">
                      <span className="text-label">{t.speaker}: </span>
                      {t.text}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </Section>
      </div>

      <footer className="mt-10 flex flex-col gap-1 border-t pt-6 text-meta text-muted-foreground sm:flex-row sm:justify-between sm:gap-6">
        <p>AI-generated. Quotes are checked against your transcript; &lsquo;Inferred&rsquo; findings are interpretations.</p>
        <p className="shrink-0 tabular">
          {meta.quotes_verified} of {meta.quotes_total} quotes verified
          {meta.findings_downgraded > 0 && ` · ${meta.findings_downgraded} downgraded to Inferred`}
        </p>
      </footer>
    </div>
  );
}
