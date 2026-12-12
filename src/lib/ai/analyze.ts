import "server-only";

import type { z } from "zod";

import { AnalysisError, GEMINI_TIMEOUT_MS, generateStructured } from "@/lib/ai/gemini";
import { computeMetrics } from "@/lib/ai/metrics";
import { preprocessTranscript } from "@/lib/ai/preprocess";
import { buildUserInput, COACH_PROMPT, DEAL_ANALYST_PROMPT, DYNAMICS_PROMPT } from "@/lib/ai/prompt";
import {
  capCoachOutput,
  capDealOutput,
  capDynamicsOutput,
  CoachAgentSchema,
  DealAgentSchema,
  DynamicsAgentSchema,
  toGeminiJsonSchema,
  type AnalysisResult,
  type CoachAgentOutput,
  type DealAgentOutput,
  type DynamicsAgentOutput,
} from "@/lib/ai/schema";
import { countBuyingSignals, verifyAnalysis } from "@/lib/ai/verify";

export type AnalysisInput = {
  title: string;
  prospectCompany: string | null;
  dealContext: string | null;
  transcript: string;
};

export type AnalysisOutcome = {
  result: AnalysisResult;
  interestScore: number;
  buyingSignalCount: number;
  model: string;
};

/** Only start a second attempt if at least this much of the budget is left. */
const MIN_RETRY_BUDGET_MS = 20_000;

type AgentSpec<T> = {
  name: "deal" | "coach" | "dynamics";
  system: string;
  schema: z.ZodType<T>;
  cap: (data: T) => T;
};

const DEAL_AGENT: AgentSpec<DealAgentOutput> = {
  name: "deal",
  system: DEAL_ANALYST_PROMPT,
  schema: DealAgentSchema,
  cap: capDealOutput,
};
const COACH_AGENT: AgentSpec<CoachAgentOutput> = {
  name: "coach",
  system: COACH_PROMPT,
  schema: CoachAgentSchema,
  cap: capCoachOutput,
};
const DYNAMICS_AGENT: AgentSpec<DynamicsAgentOutput> = {
  name: "dynamics",
  system: DYNAMICS_PROMPT,
  schema: DynamicsAgentSchema,
  cap: capDynamicsOutput,
};

/** Parses and validates model JSON. On failure, returns a log-safe reason (paths only, no content). */
function parseJson<T>(text: string, schema: z.ZodType<T>): { ok: true; data: T } | { ok: false; reason: string } {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, reason: "json_parse_failed" };
  }
  const parsed = schema.safeParse(json);
  if (parsed.success) return { ok: true, data: parsed.data };
  const paths = [...new Set(parsed.error.issues.map((i) => i.path.join(".") || "(root)"))].slice(0, 5);
  return { ok: false, reason: `schema_mismatch at ${paths.join(", ")}` };
}

/** One agent: Gemini structured output → schema validation, with one retry on a format failure. */
async function runAgent<T>(spec: AgentSpec<T>, input: string, deadline: number): Promise<{ data: T; model: string }> {
  const schema = toGeminiJsonSchema(spec.schema);
  const failures: string[] = [];
  for (let attempt = 1; attempt <= 2; attempt++) {
    const remaining = deadline - Date.now();
    if (attempt > 1 && remaining < MIN_RETRY_BUDGET_MS) break;

    const { text, model } = await generateStructured({
      system: spec.system,
      input,
      schema,
      signal: AbortSignal.timeout(Math.max(remaining, 1)),
    });
    const parsed = parseJson(text, spec.schema);
    if (parsed.ok) return { data: spec.cap(parsed.data), model };
    failures.push(`attempt ${attempt}: ${parsed.reason}`);
  }
  throw new AnalysisError(
    "invalid_output",
    "The model's response didn't match the expected format.",
    `agent=${spec.name} ${failures.join("; ") || "retry budget exhausted"}`
  );
}

/** Log-safe line for an optional agent that failed (codes and scrubbed diagnostics only). */
function logOptionalFailure(name: string, reason: unknown) {
  const detail = reason instanceof AnalysisError ? `code=${reason.code} ${reason.diagnostic}` : "unexpected_error";
  console.warn(`[analysis] optional agent ${name} failed: ${detail}`);
}

/**
 * Preprocess → three agents in parallel (deal analyst, coach, deal dynamics)
 * → evidence verification → code-computed metrics.
 *
 * The deal analyst is required: if it fails, the analysis fails. The coach and
 * dynamics agents are optional: if one fails, its report sections are marked
 * unavailable and the rest of the report is still delivered.
 */
export async function runAnalysis(input: AnalysisInput): Promise<AnalysisOutcome> {
  const deadline = Date.now() + GEMINI_TIMEOUT_MS;
  const pre = preprocessTranscript(input.transcript);
  const userInput = buildUserInput({
    numberedTranscript: pre.numbered,
    title: input.title,
    prospectCompany: input.prospectCompany,
    dealContext: input.dealContext,
  });

  const [deal, coach, dynamics] = await Promise.allSettled([
    runAgent(DEAL_AGENT, userInput, deadline),
    runAgent(COACH_AGENT, userInput, deadline),
    runAgent(DYNAMICS_AGENT, userInput, deadline),
  ]);

  if (deal.status === "rejected") {
    throw deal.reason instanceof AnalysisError
      ? deal.reason
      : new AnalysisError("provider", "The AI provider returned an error.", "agent=deal unexpected_error");
  }
  if (coach.status === "rejected") logOptionalFailure("coach", coach.reason);
  if (dynamics.status === "rejected") logOptionalFailure("dynamics", dynamics.reason);

  const { speakers, ...dealOutput } = deal.value.data;
  const coachOutput = coach.status === "fulfilled" ? coach.value.data : null;
  const dynamicsOutput = dynamics.status === "fulfilled" ? dynamics.value.data : null;

  const result = verifyAnalysis(
    {
      ...dealOutput,
      missed_opportunities: coachOutput?.missed_opportunities ?? [],
      rep_performance: coachOutput?.rep_performance ?? { strengths: [], improvements: [] },
    },
    pre.turns,
    { model: deal.value.model, speakerLabelsDetected: pre.speakerLabelsDetected },
    {
      speakers,
      coach: coachOutput,
      dynamics: dynamicsOutput,
      metrics: computeMetrics(pre.turns, speakers, pre.speakerLabelsDetected),
    }
  );

  return {
    result,
    interestScore: result.interest.score,
    buyingSignalCount: countBuyingSignals(result),
    model: deal.value.model,
  };
}
