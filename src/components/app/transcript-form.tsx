"use client";

import { useActionState, useId, useState, useTransition } from "react";
import Link from "next/link";
import { ClipboardPaste, Info, Upload, X } from "lucide-react";

import {
  createAnalysis,
  createUploadedAnalyses,
  prepareRecordingUploads,
  type CreateAnalysisState,
  type UploadItem,
} from "@/app/actions/analyses";
import { putRecording, UploadPanel, useUploadEntries } from "@/components/app/upload-panel";
import { FormAlert } from "@/components/auth/form-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useFormValidation } from "@/hooks/use-form-validation";
import { sampleConversations, type SampleConversation } from "@/lib/samples";
import {
  COMPANY_MAX_CHARS,
  DEAL_CONTEXT_MAX_CHARS,
  TITLE_MAX_CHARS,
  TRANSCRIPT_MAX_CHARS,
  TRANSCRIPT_MIN_CHARS,
  validateCompany,
  validateDealContext,
  validateTitle,
  validateTranscript,
} from "@/lib/transcript";
import { cn } from "@/lib/utils";

type Field = "title" | "prospectCompany" | "dealContext" | "transcript";
type Values = Record<Field, string>;
type Mode = "paste" | "upload";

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
  initialMode = "paste",
  billingAvailable = false,
  recordingsEnabled = false,
}: {
  remaining: number;
  initialValues?: Partial<Values>;
  initialSampleId?: string;
  initialMode?: Mode;
  /** Paid plans can be bought: the quota message links to /billing. */
  billingAvailable?: boolean;
  /** Audio recordings can be uploaded (transcription is configured on the server). */
  recordingsEnabled?: boolean;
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
  const [mode, setMode] = useState<Mode>(initialSample ? "paste" : initialMode);
  const uploads = useUploadEntries(recordingsEnabled);
  const [uploadState, setUploadState] = useState<CreateAnalysisState>({ status: "idle" });
  const [uploadFieldError, setUploadFieldError] = useState<string | undefined>();

  const ids = { title: useId(), prospectCompany: useId(), dealContext: useId(), transcript: useId() };
  const chars = values.transcript.length;
  const overLimit = chars > TRANSCRIPT_MAX_CHARS;

  const activeState = mode === "paste" ? state : uploadState;
  const serverFieldErrors = activeState.status === "error" && !serverErrorsDismissed ? (activeState.fieldErrors ?? {}) : {};
  const errorFor = (name: Field) => validation.errors[name] ?? serverFieldErrors[name];

  function change(name: Field, value: string) {
    const next = { ...values, [name]: value };
    setValues(next);
    validation.onFieldChange(name, value, next);
    setServerErrorsDismissed(true);
    if (name === "transcript" && sample && value !== sample.transcript) setSample(undefined);
  }

  function loadSample(s: SampleConversation) {
    setMode("paste");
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
    if (mode === "upload") return submitUploads();
    const invalid = validation.validateAll(values);
    if (invalid) {
      document.getElementById(ids[invalid])?.focus();
      return;
    }
    const formData = new FormData(e.currentTarget);
    setServerErrorsDismissed(false);
    startTransition(() => formAction(formData));
  }

  /**
   * Uploads: recordings go straight to private storage with signed upload
   * URLs (quota for the whole batch is checked first), then one analysis
   * starts per file. Nothing is charged until an analysis completes.
   */
  function submitUploads() {
    setServerErrorsDismissed(false);
    setUploadState({ status: "idle" });
    // Only the shared detail fields apply in this mode.
    const detailErrors = (["title", "prospectCompany", "dealContext"] as const).filter((f) => validators[f](values[f]));
    if (detailErrors.length) {
      // A stand-in transcript so only the detail fields report errors.
      validation.validateAll({ ...values, transcript: "x".repeat(TRANSCRIPT_MIN_CHARS) });
      document.getElementById(ids[detailErrors[0]])?.focus();
      return;
    }
    const { entries } = uploads;
    if (!entries.length) return setUploadFieldError("Add at least one recording or transcript file.");
    if (entries.some((e) => e.status === "preparing")) return setUploadFieldError("Wait until every file is ready.");
    if (entries.some((e) => e.status === "error")) return setUploadFieldError("Remove the files that can't be used, then try again.");
    if (entries.length > remaining) {
      return setUploadFieldError(`You have ${remaining} ${remaining === 1 ? "analysis" : "analyses"} left this month. Remove ${entries.length - remaining} ${entries.length - remaining === 1 ? "file" : "files"}.`);
    }
    setUploadFieldError(undefined);

    startTransition(async () => {
      const recordings = entries.filter((e) => e.kind === "recording");
      const paths = new Map<string, string>();
      if (recordings.length) {
        const prepared = await prepareRecordingUploads(
          recordings.map((e) => ({ name: e.file.name, size: e.blob!.size, contentType: e.contentType! })),
          entries.length
        );
        if (prepared.status === "error") return setUploadState(prepared);
        for (const [i, entry] of recordings.entries()) {
          const { path, token } = prepared.uploads[i];
          uploads.update(entry.id, { status: "uploading", progress: 0 });
          try {
            await putRecording(path, token, entry.blob!, entry.contentType!, (p) => uploads.update(entry.id, { progress: p }));
          } catch {
            uploads.update(entry.id, { status: "ready", progress: 0 });
            return setUploadState({ status: "error", code: "failed", message: `“${entry.file.name}” didn't upload. Check your connection and try again. No credit was used.` });
          }
          uploads.update(entry.id, { status: "uploaded", progress: 0 });
          paths.set(entry.id, path);
        }
      }
      const items: UploadItem[] = entries.map((e) =>
        e.kind === "recording"
          ? { kind: "recording", name: e.file.name, path: paths.get(e.id)!, seconds: e.seconds! }
          : { kind: "transcript", name: e.file.name, transcript: e.transcript! }
      );
      const result = await createUploadedAnalyses({
        title: values.title,
        prospectCompany: values.prospectCompany,
        dealContext: values.dealContext,
        items,
      });
      // Success redirects; anything returned is an error.
      if (result.status === "error") {
        setUploadState(result);
        for (const e of entries) if (e.status !== "error") uploads.update(e.id, { status: "ready", progress: 0 });
      }
    });
  }

  const formError = activeState.status === "error" && !pending ? activeState : null;
  const usableFiles = uploads.entries.filter((e) => e.status !== "error").length;
  const uses = mode === "upload" ? Math.max(usableFiles, 1) : 1;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_18rem] xl:gap-8">
      <aside className="self-start rounded-card border bg-card p-5 shadow-card xl:sticky xl:top-24 xl:order-2" aria-labelledby="samples-side">
        <h2 id="samples-side" className="text-label text-foreground">
          Try a sample transcript
        </h2>
        <p className="mt-0.5 text-meta text-muted-foreground">Fictional conversations, written for demonstration.</p>
        <ul className="mt-3 flex flex-wrap gap-2 xl:grid">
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
                    "w-full rounded-control border bg-background px-3.5 py-2.5 text-left transition-[background-color,border-color,box-shadow] duration-150 ease-out outline-hidden hover:border-border-strong hover:bg-card hover:shadow-xs focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50",
                    active && "border-brand bg-brand-subtle ring-1 ring-brand hover:bg-brand-subtle"
                  )}
                >
                  <span className="block text-label text-foreground">{s.title}</span>
                  <span className="block text-meta text-muted-foreground">
                    {s.industry} · {s.durationMinutes} min
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <h2 className="mt-8 hidden text-label text-foreground xl:block">For the best results</h2>
        <ul className="mt-2 hidden list-disc space-y-1.5 pl-4 text-meta text-muted-foreground xl:block">
          <li>Label speakers so findings are attributed correctly.</li>
          <li>Include the whole conversation; signals often appear at the end.</li>
          <li>Remove passwords, card numbers or other secrets first.</li>
        </ul>
      </aside>

      <form noValidate onSubmit={onSubmit} className="min-w-0 rounded-card border bg-card p-6 shadow-card sm:p-7 xl:order-1" aria-busy={pending}>
        <fieldset disabled={pending} className="space-y-4">
          <legend className="sr-only">Conversation details</legend>

          {formError && (
            <FormAlert
              variant={formError.code === "preview" || formError.code === "quota" ? "warning" : "destructive"}
              title={formError.code === "invalid" ? "Check the highlighted fields" : formError.message}
            >
              {formError.code === "quota" && billingAvailable && (
                <Link href="/billing" className="text-label text-brand-text underline-offset-4 hover:underline">
                  Upgrade plan
                </Link>
              )}
            </FormAlert>
          )}

          <Tabs
            value={mode}
            onValueChange={(v) => {
              setMode(v as Mode);
              setServerErrorsDismissed(true);
            }}
          >
            <TabsList variant="pill" aria-label="How to add the conversation">
              <TabsTrigger value="paste">
                <ClipboardPaste aria-hidden="true" />
                Paste text
              </TabsTrigger>
              <TabsTrigger value="upload">
                <Upload aria-hidden="true" />
                Upload files
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {sample && mode === "paste" && (
            <div className="flex items-center justify-between gap-3 rounded-control bg-muted px-3.5 py-2.5">
              <p className="min-w-0 text-meta text-muted-foreground">
                <span className="text-label text-foreground">Sample loaded.</span> {sample.seller.company} ×{" "}
                {sample.prospect.company} is fictional. Analyzing it uses one of your analyses.
              </p>
              <Button type="button" variant="ghost" size="icon-sm" onClick={clearSample} aria-label="Clear sample">
                <X />
              </Button>
            </div>
          )}

          {mode === "paste" ? (
            <div className="grid gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor={ids.transcript}>Transcript</Label>
                <span className={cn("text-meta text-muted-foreground tabular", overLimit && "text-destructive-text")}>
                  {chars.toLocaleString("en-US")} / {TRANSCRIPT_MAX_CHARS.toLocaleString("en-US")}
                </span>
              </div>
              <Textarea
                id={ids.transcript}
                name="transcript"
                value={values.transcript}
                onChange={(e) => change("transcript", e.target.value)}
                onBlur={(e) => validation.onFieldBlur("transcript", e.target.value, values)}
                placeholder={"Rep: What prompted you to look at this now?\nCustomer: Our current contract ends in March…"}
                aria-invalid={errorFor("transcript") ? true : undefined}
                aria-describedby={errorFor("transcript") ? `${ids.transcript}-error` : undefined}
                className="min-h-72 resize-y [field-sizing:fixed]"
              />
              {errorFor("transcript") && (
                <p id={`${ids.transcript}-error`} className="text-meta text-destructive-text">
                  {errorFor("transcript")}
                </p>
              )}
            </div>
          ) : (
            <UploadPanel
              entries={uploads.entries}
              onAdd={(files) => {
                setUploadFieldError(undefined);
                setServerErrorsDismissed(true);
                uploads.add(files);
              }}
              onRemove={(id) => {
                setUploadFieldError(undefined);
                uploads.remove(id);
              }}
              disabled={pending}
              recordingsEnabled={recordingsEnabled}
              limitNote={uploads.limitNote}
              error={uploadFieldError}
            />
          )}

          <div className="grid gap-4 border-t pt-5">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-label text-foreground">Details</h3>
              <span className="text-meta text-muted-foreground">Optional</span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                id={ids.title}
                name="title"
                label={mode === "upload" && usableFiles > 1 ? "Name prefix" : "Conversation name"}
                value={values.title}
                placeholder={mode === "upload" ? "Uses the file name if empty" : "e.g. Discovery call"}
                maxLength={TITLE_MAX_CHARS + 20}
                error={errorFor("title")}
                onChange={(v) => change("title", v)}
                onBlur={(v) => validation.onFieldBlur("title", v, values)}
              />
              <TextField
                id={ids.prospectCompany}
                name="prospectCompany"
                label="Prospect company"
                value={values.prospectCompany}
                placeholder="e.g. Acme Corp"
                maxLength={COMPANY_MAX_CHARS + 20}
                error={errorFor("prospectCompany")}
                onChange={(v) => change("prospectCompany", v)}
                onBlur={(v) => validation.onFieldBlur("prospectCompany", v, values)}
              />
            </div>
            <div className="grid gap-1.5">
              <div className="flex items-center gap-1.5">
                <Label htmlFor={ids.dealContext}>Deal context</Label>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      className="rounded-full text-muted-foreground outline-hidden hover:text-foreground focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
                      aria-label="About deal context"
                    >
                      <Info className="size-3.5" aria-hidden="true" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-64">
                    What you sell and where the deal stands. Used as background only, never as something the customer said. Up to{" "}
                    {DEAL_CONTEXT_MAX_CHARS.toLocaleString("en-US")} characters.
                  </TooltipContent>
                </Tooltip>
              </div>
              <Textarea
                id={ids.dealContext}
                name="dealContext"
                rows={2}
                value={values.dealContext}
                onChange={(e) => change("dealContext", e.target.value)}
                onBlur={(e) => validation.onFieldBlur("dealContext", e.target.value, values)}
                placeholder="e.g. Managed cloud services, second call"
                aria-invalid={errorFor("dealContext") ? true : undefined}
                aria-describedby={errorFor("dealContext") ? `${ids.dealContext}-error` : undefined}
                className="min-h-16 resize-y"
              />
              {errorFor("dealContext") && (
                <p id={`${ids.dealContext}-error`} className="text-meta text-destructive-text">
                  {errorFor("dealContext")}
                </p>
              )}
            </div>
          </div>
        </fieldset>

        <div className="mt-6 -mx-6 -mb-6 flex flex-col-reverse gap-3 rounded-b-card border-t bg-muted/50 px-6 py-4 sm:-mx-7 sm:-mb-7 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <p className="text-meta text-muted-foreground tabular" aria-live="polite">
            {pending
              ? mode === "upload"
                ? "Uploading and starting…"
                : "Starting the analysis…"
              : `${remaining} ${remaining === 1 ? "analysis" : "analyses"} left this month · uses ${uses}`}
          </p>
          <Button type="submit" size="lg" loading={pending}>
            {pending ? "Analyzing…" : mode === "upload" && usableFiles > 1 ? `Analyze ${usableFiles} files` : "Analyze"}
          </Button>
        </div>
      </form>
    </div>
  );
}

function TextField({
  id,
  name,
  label,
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
  value: string;
  placeholder?: string;
  maxLength?: number;
  error?: string;
  onChange: (value: string) => void;
  onBlur: (value: string) => void;
}) {
  return (
    <div className="grid content-start gap-1.5">
      <Label htmlFor={id}>{label}</Label>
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
        <p id={`${id}-error`} className="text-meta text-destructive-text">
          {error}
        </p>
      )}
    </div>
  );
}
