import assert from "node:assert/strict";
import { test } from "node:test";

import { geminiConfigProblem, scrubForLog } from "@/lib/ai/gemini";
import { capModelOutput, LIMITS, modelOutputJsonSchema, type ModelOutput } from "@/lib/ai/schema";

function withEnv(env: Record<string, string | undefined>, fn: () => void) {
  const saved = Object.fromEntries(Object.keys(env).map((k) => [k, process.env[k]]));
  for (const [k, v] of Object.entries(env)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  try {
    fn();
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

test("detects a repeated variable name in GEMINI_MODEL", () => {
  withEnv({ GEMINI_API_KEY: "test-key", GEMINI_MODEL: "GEMINI_MODEL=gemini-3.7-flash", GEMINI_THINKING_LEVEL: undefined }, () => {
    assert.match(geminiConfigProblem() ?? "", /malformed.*repeated/);
  });
});

test("accepts a well-formed model id and thinking level", () => {
  withEnv({ GEMINI_API_KEY: "test-key", GEMINI_MODEL: "gemini-3.5-flash", GEMINI_THINKING_LEVEL: "minimal" }, () => {
    assert.equal(geminiConfigProblem(), null);
  });
  withEnv({ GEMINI_API_KEY: "test-key", GEMINI_MODEL: "models/gemini-3.5-flash", GEMINI_THINKING_LEVEL: undefined }, () => {
    assert.equal(geminiConfigProblem(), null);
  });
});

test("flags missing values and invalid thinking levels without echoing values", () => {
  withEnv({ GEMINI_API_KEY: undefined, GEMINI_MODEL: "gemini-3.5-flash" }, () => {
    assert.equal(geminiConfigProblem(), "GEMINI_API_KEY is not set");
  });
  withEnv({ GEMINI_API_KEY: "secret-value", GEMINI_MODEL: "gemini-3.5-flash", GEMINI_THINKING_LEVEL: "turbo" }, () => {
    const problem = geminiConfigProblem() ?? "";
    assert.match(problem, /GEMINI_THINKING_LEVEL/);
    assert.ok(!problem.includes("secret-value"));
  });
});

test("scrubForLog removes keys and key-like strings", () => {
  const out = scrubForLog("bad key AQ.Ab1234567890xyz and AIzaSyA1234567890abcdef and mykey123", "mykey123");
  assert.ok(!out.includes("AQ.Ab"));
  assert.ok(!out.includes("AIza"));
  assert.ok(!out.includes("mykey123"));
});

test("Gemini schema has no array length constraints (they cause 'too many states')", () => {
  assert.ok(!JSON.stringify(modelOutputJsonSchema()).includes("maxItems"));
});

test("capModelOutput enforces list limits in code", () => {
  const f = { title: "t", explanation: "e", basis: "stated" as const, confidence: "high" as const,
    evidence: Array.from({ length: 5 }, (_, i) => ({ turn_id: `T${i + 1}`, speaker: "C", quote: `quote number ${i}` })) };
  const many = Array.from({ length: 10 }, () => f);
  const o: ModelOutput = {
    summary: "s", customer_needs: many, pain_points: [], buying_signals: [], objections: [], missed_opportunities: [],
    competitor_mentions: [], interest: { score: 50, rationale: "r", evidence: f.evidence },
    rep_performance: { strengths: many, improvements: [] },
    next_steps: Array.from({ length: 9 }, () => ({ action: "a", owner: "rep" as const, rationale: "r" })),
    follow_up_email: { subject: "s", body: "b" },
    data_quality: { transcript_quality: "good", speaker_labels_detected: true, notes: "" },
  };
  const c = capModelOutput(o);
  assert.equal(c.customer_needs.length, LIMITS.findings);
  assert.equal(c.customer_needs[0].evidence.length, LIMITS.evidencePerItem);
  assert.equal(c.interest.evidence.length, LIMITS.evidencePerItem);
  assert.equal(c.rep_performance.strengths.length, LIMITS.repPerformance);
  assert.equal(c.next_steps.length, LIMITS.nextSteps);
});

test("parseProviderError reads Google's error body (not the generic SDK message)", async () => {
  const { parseProviderError } = await import("@/lib/ai/gemini");
  const invalidKey = {
    name: "eX", // minified class name in production builds
    status: 400,
    message: '400 API error occurred: {"httpMeta":{"response":{},"request":{}}}',
    error: { httpMeta: { response: {}, request: {} } },
    body: JSON.stringify([
      {
        error: {
          code: 400,
          message: "API key not valid. Please pass a valid API key.",
          status: "INVALID_ARGUMENT",
          details: [{ "@type": "type.googleapis.com/google.rpc.ErrorInfo", reason: "API_KEY_INVALID" }],
        },
      },
    ]),
  };
  assert.deepEqual(parseProviderError(invalidKey), {
    http: 400,
    status: "INVALID_ARGUMENT",
    reason: "API_KEY_INVALID",
    message: "API key not valid. Please pass a valid API key.",
  });

  const notFound = { status: 404, message: "Model 'x' not found. Did you mean 'y'?" };
  assert.equal(parseProviderError(notFound).message, "Model 'x' not found. Did you mean 'y'?");
  assert.equal(parseProviderError(notFound).http, 404);
});
