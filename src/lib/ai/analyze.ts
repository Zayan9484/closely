import "server-only";

import type { z } from "zod";

import { ANALYSIS_TIMEOUT_MS, AnalysisError, generateStructured, type AgentName } from "@/lib/ai/claude";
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
const MIN_RETRY_BUDGET_MS = 40_000;

type AgentSpec<T> = {
  name: AgentName;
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

/** One agent: Claude structured output (schema-validated by the SDK), with one retry on a format failure. */
async function runAgent<T>(spec: AgentSpec<T>, input: string, deadline: number): Promise<{ data: T; model: string }> {
  const failures: string[] = [];
  for (let attempt = 1; attempt <= 2; attempt++) {
    if (attempt > 1 && deadline - Date.now() < MIN_RETRY_BUDGET_MS) break;
    try {
      const { data, model } = await generateStructured({ agent: spec.name, system: spec.system, input, schema: spec.schema, deadline });
      return { data: spec.cap(data), model };
    } catch (err) {
      // Only a malformed output is worth a second attempt; transport retries happen inside the SDK.
      if (err instanceof AnalysisError && err.code === "invalid_output") {
        failures.push(`attempt ${attempt}: ${err.diagnostic}`);
        continue;
      }
      throw err;
    }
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
  const deadline = Date.now() + ANALYSIS_TIMEOUT_MS;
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

  const { speakers, customer_questions, ...dealOutput } = deal.value.data;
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
      customer_questions,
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
