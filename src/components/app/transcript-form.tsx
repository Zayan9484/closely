"use client";

import { useActionState, useId, useState, useTransition } from "react";
import { Sparkles, X } from "lucide-react";

import { createAnalysis, type CreateAnalysisState } from "@/app/actions/analyses";
import { FormAlert } from "@/components/auth/form-alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useFormValidation } from "@/hooks/use-form-validation";
import { sampleConversations, type SampleConversation } from "@/lib/samples";
import {
  COMPANY_MAX_CHARS,
  DEAL_CONTEXT_MAX_CHARS,
  TITLE_MAX_CHARS,
  TRANSCRIPT_MAX_CHARS,
  validateCompany,
  validateDealContext,
  validateTitle,
  validateTranscript,
} from "@/lib/transcript";
import { cn } from "@/lib/utils";

type Field = "title" | "prospectCompany" | "dealContext" | "transcript";
type Values = Record<Field, string>;

const validators = {
  title: (v: string) => validateTitle(v),
  prospectCompany: (v: string) => validateCompany(v),
  dealContext: (v: string) => validateDealContext(v),
  transcript: (v: string) => validateTranscript(v),
};

export function TranscriptForm({
  remaining,
  initialValues,
  initialSampleId,
}: {
  remaining: number;
  initialValues?: Partial<Values>;
  initialSampleId?: string;
}) {
  const initialSample = sampleConversations.find((s) => s.id === initialSampleId);
  const [sample, setSample] = useState<SampleConversation | undefined>(initialSample);
  const [values, setValues] = useState<Values>({
    title: initialValues?.title ?? initialSample?.title ?? "",
    prospectCompany: initialValues?.prospectCompany ?? initialSample?.prospect.company ?? "",
    dealContext: initialValues?.dealContext ?? "",
    transcript: initialValues?.transcript ?? initialSample?.transcript ?? "",
  });
  const validation = useFormValidation<Field>(validators);
  const [state, formAction, actionPending] = useActionState<CreateAnalysisState, FormData>(createAnalysis, {
    status: "idle",
  });
  const [transitionPending, startTransition] = useTransition();
  const [serverErrorsDismissed, setServerErrorsDismissed] = useState(false);
  const pending = actionPending || transitionPending;

  const ids = { title: useId(), prospectCompany: useId(), dealContext: useId(), transcript: useId() };
  const chars = values.transcript.length;
  const overLimit = chars > TRANSCRIPT_MAX_CHARS;

  const serverFieldErrors = state.status === "error" && !serverErrorsDismissed ? (state.fieldErrors ?? {}) : {};
  const errorFor = (name: Field) => validation.errors[name] ?? serverFieldErrors[name];

  function change(name: Field, value: string) {
    const next = { ...values, [name]: value };
    setValues(next);
    validation.onFieldChange(name, value, next);
    setServerErrorsDismissed(true);
    if (name === "transcript" && sample && value !== sample.transcript) setSample(undefined);
  }

  function loadSample(s: SampleConversation) {
    setSample(s);
    setValues({ title: s.title, prospectCompany: s.prospect.company, dealContext: "", transcript: s.transcript });
    validation.reset();
  }

  function clearSample() {
    setSample(undefined);
    setValues({ title: "", prospectCompany: "", dealContext: "", transcript: "" });
    validation.reset();
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const invalid = validation.validateAll(values);
    if (invalid) {
      document.getElementById(ids[invalid])?.focus();
      return;
    }
    const formData = new FormData(e.currentTarget);
    setServerErrorsDismissed(false);
    startTransition(() => formAction(formData));
  }

  const formError = state.status === "error" && !pending ? state : null;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <form noValidate onSubmit={onSubmit} className="min-w-0 rounded-card border bg-card" aria-busy={pending}>
        <fieldset disabled={pending} className="space-y-5 p-5">
          <legend className="sr-only">Conversation details</legend>

          {formError && (
            <FormAlert
              variant={formError.code === "preview" || formError.code === "quota" ? "warning" : "destructive"}
              title={formError.code === "invalid" ? "Check the highlighted fields" : formError.message}
            />
          )}

          {sample && (
            <div className="flex items-start justify-between gap-3 rounded-control border border-dashed px-4 py-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-label text-foreground">Sample transcript loaded</p>
                  <Badge variant="outline">Fictional</Badge>
                </div>
                <p className="mt-0.5 text-meta text-pretty text-muted-foreground">
                  {sample.seller.company} × {sample.prospect.company} was written for demonstration. It isn&apos;t real
                  customer data. Analyzing it uses one of your analyses.
                </p>
              </div>
              <Button type="button" variant="ghost" size="icon-sm" onClick={clearSample} aria-label="Clear sample">
                <X />
              </Button>
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              id={ids.title}
              name="title"
              label="Conversation name"
              optional
              value={values.title}
              placeholder="e.g. Acme Corp — discovery call"
              maxLength={TITLE_MAX_CHARS + 20}
              error={errorFor("title")}
              onChange={(v) => change("title", v)}
              onBlur={(v) => validation.onFieldBlur("title", v, values)}
            />
            <TextField
              id={ids.prospectCompany}
              name="prospectCompany"
              label="Prospect company"
              optional
              value={values.prospectCompany}
              placeholder="e.g. Acme Corp"
              maxLength={COMPANY_MAX_CHARS + 20}
              error={errorFor("prospectCompany")}
              onChange={(v) => change("prospectCompany", v)}
              onBlur={(v) => validation.onFieldBlur("prospectCompany", v, values)}
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor={ids.dealContext}>
              Deal context <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              id={ids.dealContext}
              name="dealContext"
              value={values.dealContext}
              onChange={(e) => change("dealContext", e.target.value)}
              onBlur={(e) => validation.onFieldBlur("dealContext", e.target.value, values)}
              placeholder="What you sell and where the deal stands, e.g. “Managed cloud services; second call, pricing not yet discussed.”"
              aria-invalid={errorFor("dealContext") ? true : undefined}
              aria-describedby={`${ids.dealContext}-${errorFor("dealContext") ? "error" : "hint"}`}
              className="min-h-20 resize-y"
            />
            {errorFor("dealContext") ? (
              <p id={`${ids.dealContext}-error`} className="text-meta text-destructive">
                {errorFor("dealContext")}
              </p>
            ) : (
              <p id={`${ids.dealContext}-hint`} className="text-meta text-muted-foreground">
                Improves accuracy. It&apos;s used as background only, never as something the customer said. Up to{" "}
                {DEAL_CONTEXT_MAX_CHARS.toLocaleString("en-US")} characters.
              </p>
            )}
          </div>

          <div className="grid gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor={ids.transcript}>Transcript</Label>
              <span className={cn("text-meta text-muted-foreground tabular", overLimit && "text-destructive")}>
                {chars.toLocaleString("en-US")} / {TRANSCRIPT_MAX_CHARS.toLocaleString("en-US")}
              </span>
            </div>
            <Textarea
              id={ids.transcript}
              name="transcript"
              value={values.transcript}
              onChange={(e) => change("transcript", e.target.value)}
              onBlur={(e) => validation.onFieldBlur("transcript", e.target.value, values)}
              placeholder={"Paste your conversation here, for example:\n\nRep: What prompted you to look at this now?\nCustomer: Our current contract ends in March and…"}
              aria-invalid={errorFor("transcript") ? true : undefined}
              aria-describedby={`${ids.transcript}-${errorFor("transcript") ? "error" : "hint"}`}
              className="min-h-80 resize-y [field-sizing:fixed]"
            />
            {errorFor("transcript") ? (
              <p id={`${ids.transcript}-error`} className="text-meta text-destructive">
                {errorFor("transcript")}
              </p>
            ) : (
              <p id={`${ids.transcript}-hint`} className="text-meta text-muted-foreground">
                Include speaker labels like <span className="font-medium text-foreground">Customer:</span> and{" "}
                <span className="font-medium text-foreground">Rep:</span> for best results.
              </p>
            )}
          </div>
        </fieldset>

        <div className="flex flex-col gap-3 border-t px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-meta text-muted-foreground tabular" aria-live="polite">
            {pending
              ? "This usually takes 15–40 seconds."
              : `${remaining} ${remaining === 1 ? "analysis" : "analyses"} left this month · uses 1`}
          </p>
          <Button type="submit" loading={pending}>
            <Sparkles data-icon="inline-start" />
            {pending ? "Analyzing…" : "Analyze conversation"}
          </Button>
        </div>
      </form>

      <aside className="grid content-start gap-4">
        <section className="rounded-card border bg-card p-5" aria-labelledby="samples-side">
          <h2 id="samples-side" className="text-subheading text-foreground">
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
                    disabled={pending}
                    onClick={() => loadSample(s)}
                    aria-pressed={active}
                    className={cn(
                      "w-full rounded-control border px-3 py-2.5 text-left transition-colors duration-150 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/30 disabled:opacity-50",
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

        <section className="rounded-card border bg-card p-5" aria-labelledby="tips-heading">
          <h2 id="tips-heading" className="text-subheading text-foreground">
            For the best results
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-4 text-meta text-pretty text-muted-foreground marker:text-muted-foreground">
            <li>Label speakers so findings can be attributed correctly.</li>
            <li>Include the whole conversation. Signals often appear in the last few minutes.</li>
            <li>Remove passwords, card numbers or other secrets before pasting.</li>
          </ul>
        </section>
      </aside>
    </div>
  );
}

function TextField({
  id,
  name,
  label,
  optional,
  value,
  placeholder,
  maxLength,
  error,
  onChange,
  onBlur,
}: {
  id: string;
  name: string;
  label: string;
  optional?: boolean;
  value: string;
  placeholder?: string;
  maxLength?: number;
  error?: string;
  onChange: (value: string) => void;
  onBlur: (value: string) => void;
}) {
  return (
    <div className="grid content-start gap-1.5">
      <Label htmlFor={id}>
        {label} {optional && <span className="font-normal text-muted-foreground">(optional)</span>}
      </Label>
      <Input
        id={id}
        name={name}
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onBlur={(e) => onBlur(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && (
        <p id={`${id}-error`} className="text-meta text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
