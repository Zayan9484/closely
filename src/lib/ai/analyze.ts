import "server-only";

import { AnalysisError, GEMINI_TIMEOUT_MS, generateStructured } from "@/lib/ai/gemini";
import { preprocessTranscript } from "@/lib/ai/preprocess";
import { buildUserInput, SYSTEM_PROMPT } from "@/lib/ai/prompt";
import { capModelOutput, ModelOutputSchema, modelOutputJsonSchema, type AnalysisResult, type ModelOutput } from "@/lib/ai/schema";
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

/** Parses and validates model JSON. On failure, returns a log-safe reason (paths only, no content). */
function parseModelJson(text: string): { ok: true; data: ModelOutput } | { ok: false; reason: string } {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, reason: "json_parse_failed" };
  }
  const parsed = ModelOutputSchema.safeParse(json);
  if (parsed.success) return { ok: true, data: capModelOutput(parsed.data) };
  const paths = [...new Set(parsed.error.issues.map((i) => i.path.join(".") || "(root)"))].slice(0, 5);
  return { ok: false, reason: `schema_mismatch at ${paths.join(", ")}` };
}

/**
 * Preprocess → Gemini (structured output) → schema validation → evidence
 * verification. Retries the model once if its output fails the schema, as
 * long as there's time left in the overall budget.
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
  const schema = modelOutputJsonSchema();

  const failures: string[] = [];
  for (let attempt = 1; attempt <= 2; attempt++) {
    const remaining = deadline - Date.now();
    if (attempt > 1 && remaining < MIN_RETRY_BUDGET_MS) break;

    const { text, model } = await generateStructured({
      system: SYSTEM_PROMPT,
      input: userInput,
      schema,
      signal: AbortSignal.timeout(Math.max(remaining, 1)),
    });

    const parsed = parseModelJson(text);
    if (!parsed.ok) {
      failures.push(`attempt ${attempt}: ${parsed.reason}`);
      continue; // schema failure: retry once
    }

    const result = verifyAnalysis(parsed.data, pre.turns, { model, speakerLabelsDetected: pre.speakerLabelsDetected });
    return {
      result,
      interestScore: result.interest.score,
      buyingSignalCount: countBuyingSignals(result),
      model,
    };
  }

  throw new AnalysisError(
    "invalid_output",
    "The model's response didn't match the expected format.",
    failures.join("; ") || "retry budget exhausted"
  );
}
