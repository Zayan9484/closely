"use client";

import { useSearchParams } from "next/navigation";
import { useId, useRef, useState } from "react";
import { Sparkles, X } from "lucide-react";

import { FormAlert } from "@/components/auth/form-alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useFormValidation } from "@/hooks/use-form-validation";
import { getSampleConversation, sampleConversations, type SampleConversation } from "@/lib/samples";
import {
  TITLE_MAX_CHARS,
  TRANSCRIPT_MAX_CHARS,
  validateTitle,
  validateTranscript,
} from "@/lib/transcript";
import { cn } from "@/lib/utils";

type Field = "title" | "transcript";
const validators = {
  title: (v: string) => validateTitle(v),
  transcript: (v: string) => validateTranscript(v),
};

export function TranscriptForm({ remaining, preview }: { remaining: number; preview: boolean }) {
  const params = useSearchParams();
  const initialSample = getSampleConversation(params.get("sample") ?? "");

  const [sample, setSample] = useState<SampleConversation | undefined>(initialSample);
  const [values, setValues] = useState<Record<Field, string>>({
    title: initialSample?.title ?? "",
    transcript: initialSample?.transcript ?? "",
  });
  const [notConnected, setNotConnected] = useState(false);
  const { errors, onFieldChange, onFieldBlur, validateAll, reset } = useFormValidation<Field>(validators);
  const titleRef = useRef<HTMLInputElement>(null);
  const transcriptRef = useRef<HTMLTextAreaElement>(null);

  const titleId = useId();
  const transcriptId = useId();
  const chars = values.transcript.length;
  const overLimit = chars > TRANSCRIPT_MAX_CHARS;

  function change(name: Field, value: string) {
    const next = { ...values, [name]: value };
    setValues(next);
    onFieldChange(name, value, next);
    if (name === "transcript" && sample && value !== sample.transcript) setSample(undefined);
  }

  function loadSample(s: SampleConversation) {
    setSample(s);
    setValues({ title: s.title, transcript: s.transcript });
    reset();
    setNotConnected(false);
  }

  function clearSample() {
    setSample(undefined);
    setValues({ title: "", transcript: "" });
    reset();
    setNotConnected(false);
    transcriptRef.current?.focus();
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const invalid = validateAll(values);
    setNotConnected(!invalid);
    if (invalid === "title") titleRef.current?.focus();
    if (invalid === "transcript") transcriptRef.current?.focus();
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <form noValidate onSubmit={onSubmit} className="min-w-0 rounded-xl border bg-card">
        <div className="space-y-5 p-5">
          {notConnected && (
            <FormAlert
              variant="warning"
              title={preview ? "Analysis isn't available in preview" : "Analysis isn't connected yet"}
            >
              Your transcript passed validation, but the AI analysis engine isn&apos;t connected yet. Nothing was
              sent or stored, and no analyses were used.
            </FormAlert>
          )}

          {sample && (
            <div className="flex items-start justify-between gap-3 rounded-lg border border-dashed px-4 py-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-label text-foreground">Sample transcript loaded</p>
                  <Badge variant="outline">Fictional</Badge>
                </div>
                <p className="mt-0.5 text-meta text-pretty text-muted-foreground">
                  {sample.seller.company} × {sample.prospect.company} was written for demonstration. It isn&apos;t
                  real customer data.
                </p>
              </div>
              <Button type="button" variant="ghost" size="icon-sm" onClick={clearSample} aria-label="Clear sample">
                <X />
              </Button>
            </div>
          )}

          <div className="grid gap-1.5">
            <Label htmlFor={titleId}>
              Conversation name <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Input
              ref={titleRef}
              id={titleId}
              value={values.title}
              onChange={(e) => change("title", e.target.value)}
              onBlur={(e) => onFieldBlur("title", e.target.value, values)}
              maxLength={TITLE_MAX_CHARS + 20}
              placeholder="e.g. Acme Corp — discovery call"
              aria-invalid={errors.title ? true : undefined}
              aria-describedby={errors.title ? `${titleId}-error` : undefined}
            />
            {errors.title && (
              <p id={`${titleId}-error`} className="text-meta text-destructive">
                {errors.title}
              </p>
            )}
          </div>

          <div className="grid gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor={transcriptId}>Transcript</Label>
              <span className={cn("text-meta text-muted-foreground tabular", overLimit && "text-destructive")}>
                {chars.toLocaleString("en-US")} / {TRANSCRIPT_MAX_CHARS.toLocaleString("en-US")}
              </span>
            </div>
            <Textarea
              id={transcriptId}
              ref={transcriptRef}
              value={values.transcript}
              onChange={(e) => change("transcript", e.target.value)}
              onBlur={(e) => onFieldBlur("transcript", e.target.value, values)}
              placeholder={
                "Paste your conversation here, for example:\n\nRep: What prompted you to look at this now?\nCustomer: Our current contract ends in March and…"
              }
              aria-invalid={errors.transcript ? true : undefined}
              aria-describedby={`${transcriptId}-${errors.transcript ? "error" : "hint"}`}
              className="min-h-80 resize-y [field-sizing:fixed]"
              spellCheck={false}
            />
            {errors.transcript ? (
              <p id={`${transcriptId}-error`} className="text-meta text-destructive">
                {errors.transcript}
              </p>
            ) : (
              <p id={`${transcriptId}-hint`} className="text-meta text-muted-foreground">
                Include speaker labels like <span className="font-medium text-foreground">Customer:</span> and{" "}
                <span className="font-medium text-foreground">Rep:</span> for best results.
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-meta text-muted-foreground tabular">
            Uses 1 of your {remaining} remaining analyses this month
          </p>
          <Button type="submit">
            <Sparkles data-icon="inline-start" />
            Analyze conversation
          </Button>
        </div>
      </form>

      <aside className="grid content-start gap-4">
        <section className="rounded-xl border bg-card p-5" aria-labelledby="samples-side">
          <h2 id="samples-side" className="text-card-title text-foreground">
            Use a sample transcript
          </h2>
          <p className="mt-1 text-meta text-muted-foreground">Fictional conversations for trying the product.</p>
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
                      "w-full rounded-lg border px-3 py-2.5 text-left transition-colors duration-150 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/30",
                      active && "border-primary/40 bg-brand-subtle hover:bg-brand-subtle"
                    )}
                  >
                    <span className="block text-label text-foreground">{s.title}</span>
                    <span className="block text-caption font-normal text-muted-foreground">
                      {s.industry} · {s.durationMinutes} min
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="rounded-xl border bg-card p-5" aria-labelledby="tips-heading">
          <h2 id="tips-heading" className="text-card-title text-foreground">
            For the best results
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-4 text-meta text-pretty text-muted-foreground marker:text-subtle-foreground">
            <li>Label speakers so findings can be attributed correctly.</li>
            <li>Include the whole conversation. Signals often appear in the last few minutes.</li>
            <li>Remove passwords, card numbers or other secrets before pasting.</li>
          </ul>
        </section>
      </aside>
    </div>
  );
}
