import "server-only";

import { AnalysisError, GEMINI_TIMEOUT_MS, generateStructured } from "@/lib/ai/gemini";
import { preprocessTranscript } from "@/lib/ai/preprocess";
import { buildUserInput, SYSTEM_PROMPT } from "@/lib/ai/prompt";
import { ModelOutputSchema, modelOutputJsonSchema, type AnalysisResult } from "@/lib/ai/schema";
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

function parseModelJson(text: string) {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return null;
  }
  const parsed = ModelOutputSchema.safeParse(json);
  return parsed.success ? parsed.data : null;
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

  for (let attempt = 1; attempt <= 2; attempt++) {
    const remaining = deadline - Date.now();
    if (attempt > 1 && remaining < MIN_RETRY_BUDGET_MS) break;

    const { text, model } = await generateStructured({
      system: SYSTEM_PROMPT,
      input: userInput,
      schema,
      signal: AbortSignal.timeout(Math.max(remaining, 1)),
    });

    const output = parseModelJson(text);
    if (!output) continue; // schema failure: retry once

    const result = verifyAnalysis(output, pre.turns, { model, speakerLabelsDetected: pre.speakerLabelsDetected });
    return {
      result,
      interestScore: result.interest.score,
      buyingSignalCount: countBuyingSignals(result),
      model,
    };
  }

  throw new AnalysisError("invalid_output", "The model's response didn't match the expected format.");
}
