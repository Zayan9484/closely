"use client";

import { useSearchParams } from "next/navigation";
import { useId, useRef, useState } from "react";
import { PlugZap, Sparkles, X } from "lucide-react";

import { SyntheticBadge } from "@/components/shared/synthetic-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getSampleConversation, sampleConversations, type SampleConversation } from "@/lib/samples";
import {
  TITLE_MAX_CHARS,
  TRANSCRIPT_MAX_CHARS,
  countWords,
  validateTitle,
  validateTranscript,
} from "@/lib/transcript";
import { cn } from "@/lib/utils";

type Errors = { title?: string; transcript?: string };

export function TranscriptForm({ remaining }: { remaining: number }) {
  const params = useSearchParams();
  const initialSample = getSampleConversation(params.get("sample") ?? "");

  const [sample, setSample] = useState<SampleConversation | undefined>(initialSample);
  const [title, setTitle] = useState(initialSample?.title ?? "");
  const [transcript, setTranscript] = useState(initialSample?.transcript ?? "");
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);
  const transcriptRef = useRef<HTMLTextAreaElement>(null);

  const titleId = useId();
  const transcriptId = useId();
  const chars = transcript.length;
  const words = countWords(transcript);
  const overLimit = chars > TRANSCRIPT_MAX_CHARS;

  function loadSample(s: SampleConversation) {
    setSample(s);
    setTitle(s.title);
    setTranscript(s.transcript);
    setErrors({});
    setSubmitted(false);
    transcriptRef.current?.focus({ preventScroll: true });
  }

  function clearSample() {
    setSample(undefined);
    setTitle("");
    setTranscript("");
    setSubmitted(false);
    transcriptRef.current?.focus();
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const next: Errors = { title: validateTitle(title), transcript: validateTranscript(transcript) };
    setErrors(next);
    const ok = !next.title && !next.transcript;
    setSubmitted(ok);
    if (!ok) (next.transcript ? transcriptRef.current : document.getElementById(titleId))?.focus();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <form noValidate onSubmit={onSubmit} className="min-w-0 rounded-xl border bg-card shadow-soft">
        <div className="space-y-5 p-5 sm:p-6">
          {submitted && (
            <Alert className="animate-in border-pain/30 bg-pain/[0.06] px-3.5 py-3 fade-in slide-in-from-top-1">
              <PlugZap className="text-pain" />
              <AlertTitle>Analysis isn&apos;t connected yet</AlertTitle>
              <AlertDescription>
                Your transcript passed validation, but the AI analysis engine hasn&apos;t been set up in this preview.
                Nothing was sent or stored, and no analyses were used.
              </AlertDescription>
            </Alert>
          )}

          {sample && (
            <div className="flex items-start justify-between gap-3 rounded-lg border border-dashed bg-surface px-3.5 py-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium">Sample loaded</p>
                  <SyntheticBadge />
                </div>
                <p className="mt-1 text-xs text-pretty text-muted-foreground">
                  {sample.seller.company} × {sample.prospect.company} is a fictional conversation written for
                  demonstration. It isn&apos;t real customer data.
                </p>
              </div>
              <Button type="button" variant="ghost" size="icon-sm" onClick={clearSample} aria-label="Clear sample">
                <X />
              </Button>
            </div>
          )}

          <div className="grid gap-2">
            <Label htmlFor={titleId}>
              Conversation name <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id={titleId}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={TITLE_MAX_CHARS + 20}
              placeholder="e.g. Acme Corp — discovery call"
              aria-invalid={errors.title ? true : undefined}
              aria-describedby={errors.title ? `${titleId}-error` : undefined}
              className="h-10 bg-card px-3"
            />
            {errors.title && (
              <p id={`${titleId}-error`} className="text-xs text-destructive">
                {errors.title}
              </p>
            )}
          </div>

          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <Label htmlFor={transcriptId}>Transcript</Label>
              <span className={cn("text-xs text-muted-foreground tabular", overLimit && "text-destructive")}>
                {words.toLocaleString("en-US")} words · {chars.toLocaleString("en-US")} /{" "}
                {TRANSCRIPT_MAX_CHARS.toLocaleString("en-US")}
              </span>
            </div>
            <Textarea
              id={transcriptId}
              ref={transcriptRef}
              value={transcript}
              onChange={(e) => {
                setTranscript(e.target.value);
                if (sample && e.target.value !== sample.transcript) setSample(undefined);
              }}
              placeholder={
                "Paste your conversation here. Speaker labels help, for example:\n\nJordan (Seller): What prompted you to look at this now?\nSam (Customer): Our current contract ends in March and…"
              }
              aria-invalid={errors.transcript ? true : undefined}
              aria-describedby={errors.transcript ? `${transcriptId}-error` : `${transcriptId}-hint`}
              className="h-[24rem] resize-y bg-card px-3.5 py-3 font-mono text-[0.8125rem] leading-relaxed [field-sizing:fixed] md:text-[0.8125rem]"
              spellCheck={false}
            />
            {errors.transcript ? (
              <p id={`${transcriptId}-error`} className="text-xs text-destructive">
                {errors.transcript}
              </p>
            ) : (
              <p id={`${transcriptId}-hint`} className="text-xs text-muted-foreground">
                Plain text from any recorder, meeting tool or notes. One conversation per analysis.
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-b-xl border-t bg-surface/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-xs text-muted-foreground tabular">
            Uses <span className="font-medium text-foreground">1</span> of your{" "}
            <span className="font-medium text-foreground">{remaining}</span> remaining analyses this month
          </p>
          <Button type="submit" size="lg" className="h-10 px-4">
            <Sparkles data-icon="inline-start" />
            Analyse conversation
          </Button>
        </div>
      </form>

      <aside className="grid content-start gap-4">
        <section className="rounded-xl border bg-card p-5 shadow-soft" aria-labelledby="samples-side">
          <div className="flex items-center justify-between gap-2">
            <h2 id="samples-side" className="text-sm font-semibold">
              Sample conversations
            </h2>
            <SyntheticBadge />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Fictional transcripts to explore the product.</p>
          <ul className="mt-4 grid gap-2">
            {sampleConversations.map((s) => {
              const active = sample?.id === s.id;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => loadSample(s)}
                    aria-pressed={active}
                    className={cn(
                      "w-full rounded-lg border px-3 py-2.5 text-left transition-colors outline-none hover:bg-surface focus-visible:ring-3 focus-visible:ring-ring/50",
                      active && "border-brand/40 bg-brand-subtle/50 hover:bg-brand-subtle/60"
                    )}
                  >
                    <span className="block text-[0.8125rem] font-medium">{s.title}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {s.industry} · {s.durationMinutes} min
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="rounded-xl border bg-card p-5 shadow-soft" aria-labelledby="tips-heading">
          <h2 id="tips-heading" className="text-sm font-semibold">
            For the best results
          </h2>
          <ul className="mt-3 space-y-2.5 text-xs text-pretty text-muted-foreground">
            <li className="flex gap-2">
              <span className="mt-1.5 size-1 shrink-0 rounded-full bg-brand" />
              Label speakers (e.g. &ldquo;Priya (Seller):&rdquo;) so findings can be attributed correctly.
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 size-1 shrink-0 rounded-full bg-brand" />
              Include the whole conversation — signals often appear in the last few minutes.
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 size-1 shrink-0 rounded-full bg-brand" />
              Remove passwords, card numbers or other secrets before pasting.
            </li>
          </ul>
        </section>
      </aside>
    </div>
  );
}
