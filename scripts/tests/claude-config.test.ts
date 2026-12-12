import assert from "node:assert/strict";
import { test } from "node:test";

import Anthropic from "@anthropic-ai/sdk";

import { agentConfig, claudeConfigProblem, DEFAULT_LEAD_MODEL, DEFAULT_SUBAGENT_MODEL, providerDiagnostic, scrubForLog } from "@/lib/ai/claude";
import { capModelOutput, LIMITS, type ModelOutput } from "@/lib/ai/schema";

const AGENTS = ["signals", "followup", "coach", "dynamics", "domain", "lead", "ask"] as const;
const VARS = [
  "ANTHROPIC_API_KEY",
  "ANTHROPIC_AUTH_TOKEN",
  "CLAUDE_SUBAGENT_MODEL",
  "CLAUDE_SUBAGENT_EFFORT",
  "CLAUDE_LEAD_MODEL",
  "CLAUDE_LEAD_EFFORT",
  ...AGENTS.flatMap((a) => [`CLAUDE_MODEL_${a.toUpperCase()}`, `CLAUDE_EFFORT_${a.toUpperCase()}`]),
  "CLAUDE_MAX_RETRIES",
  "CLAUDE_REFUSAL_FALLBACK",
  "ANTHROPIC_PROFILE",
  "ANTHROPIC_CONFIG_DIR",
];

/** Runs fn with exactly these Claude-related env vars set (all others cleared). */
function withEnv(env: Record<string, string>, fn: () => void) {
  const saved = Object.fromEntries(VARS.map((k) => [k, process.env[k]]));
  for (const k of VARS) delete process.env[k];
  Object.assign(process.env, env);
  try {
    fn();
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

test("defaults: Opus 5.5 lead and Sonnet 5.5 sub-agents, medium effort, refusal fallback on", () => {
  withEnv({ ANTHROPIC_API_KEY: "test-key" }, () => {
    assert.equal(DEFAULT_LEAD_MODEL, "claude-opus-5-5");
    assert.equal(DEFAULT_SUBAGENT_MODEL, "claude-sonnet-5-5");
    assert.deepEqual(agentConfig("lead"), { model: "claude-opus-5-5", effort: "medium", fallback: true });
    for (const agent of ["signals", "followup", "coach", "dynamics", "domain", "ask"] as const) {
      assert.deepEqual(agentConfig(agent), { model: "claude-sonnet-5-5", effort: "medium", fallback: true });
    }
    assert.equal(claudeConfigProblem(), null);
  });
});

test("per-agent settings override the role settings", () => {
  withEnv(
    {
      ANTHROPIC_API_KEY: "k",
      CLAUDE_SUBAGENT_MODEL: "claude-opus-5-5",
      CLAUDE_MODEL_COACH: "claude-haiku-5-5",
      CLAUDE_SUBAGENT_EFFORT: "high",
      CLAUDE_EFFORT_DYNAMICS: "low",
      CLAUDE_LEAD_EFFORT: "xhigh",
    },
    () => {
      assert.equal(agentConfig("signals").model, "claude-opus-5-5");
      assert.equal(agentConfig("signals").effort, "high");
      assert.equal(agentConfig("coach").model, "claude-haiku-5-5");
      assert.equal(agentConfig("coach").fallback, false, "no server-side fallback for models that don't support it");
      assert.equal(agentConfig("dynamics").effort, "low");
      assert.equal(agentConfig("lead").model, "claude-opus-5-5");
      assert.equal(agentConfig("lead").effort, "xhigh");
      assert.equal(claudeConfigProblem(), null);
    }
  );
});

test("the refusal fallback can be turned off", () => {
  withEnv({ ANTHROPIC_API_KEY: "k", CLAUDE_REFUSAL_FALLBACK: "off" }, () => {
    assert.equal(agentConfig("lead").fallback, false);
  });
});

test("config problems name the variable, never its value", () => {
  withEnv({}, () => assert.equal(claudeConfigProblem(), "ANTHROPIC_API_KEY is not set"));
  withEnv({ ANTHROPIC_PROFILE: "work" }, () => assert.equal(claudeConfigProblem(), null, "an ant auth profile is enough locally"));
  withEnv({ ANTHROPIC_API_KEY: "secret-value", CLAUDE_MODEL_SIGNALS: "CLAUDE_MODEL_SIGNALS=claude-sonnet-5-5" }, () => {
    const p = claudeConfigProblem() ?? "";
    assert.match(p, /CLAUDE_MODEL_SIGNALS is malformed.*repeated/);
    assert.ok(!p.includes("secret-value"));
  });
  withEnv({ ANTHROPIC_API_KEY: "k", CLAUDE_LEAD_EFFORT: "turbo" }, () => assert.match(claudeConfigProblem() ?? "", /CLAUDE_LEAD_EFFORT must be one of/));
  withEnv({ ANTHROPIC_API_KEY: "k", CLAUDE_MAX_RETRIES: "two" }, () => assert.match(claudeConfigProblem() ?? "", /CLAUDE_MAX_RETRIES/));
  withEnv({ ANTHROPIC_API_KEY: " k" }, () => assert.match(claudeConfigProblem() ?? "", /whitespace/));
});

test("scrubForLog removes keys and key-like strings", () => {
  const out = scrubForLog("bad key sk-ant-api03-abcdefghijklmnop and mykey123", "mykey123");
  assert.ok(!out.includes("sk-ant-api03"));
  assert.ok(!out.includes("mykey123"));
});

test("providerDiagnostic reports status, error type and request id, scrubbed", () => {
  const err = Anthropic.APIError.generate(
    429,
    { type: "error", error: { type: "rate_limit_error", message: "Too many requests for sk-ant-api03-abcdefghijklmnop" } },
    undefined,
    new Headers({ "request-id": "req_123" })
  );
  assert.ok(err instanceof Anthropic.RateLimitError);
  const d = providerDiagnostic(err);
  assert.match(d, /http=429/);
  assert.match(d, /type=rate_limit_error/);
  assert.match(d, /request_id=req_123/);
  assert.ok(!d.includes("sk-ant-api03"));
});

test("capModelOutput enforces list limits in code", () => {
  const f = {
    title: "t",
    explanation: "e",
    basis: "stated" as const,
    confidence: "high" as const,
    evidence: Array.from({ length: 5 }, (_, i) => ({ turn_id: `T${i + 1}`, speaker: "C", quote: `quote number ${i}` })),
  };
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
