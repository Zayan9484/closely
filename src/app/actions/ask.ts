"use server";

import { z } from "zod";

import { answerQuestion, ASK_QUESTION_MAX_CHARS, type AskTurn } from "@/lib/ai/ask";
import { AnalysisError, claudeConfigProblem } from "@/lib/ai/claude";
import type { Evidence } from "@/lib/ai/schema";
import { getAuthUser } from "@/lib/auth";
import { getAnalysis } from "@/lib/data";
import { isPreviewMode } from "@/lib/preview";

export type AskResult =
  | { status: "ok"; answer: string; citations: Evidence[]; followUps: string[] }
  | { status: "error"; message: string };

const InputSchema = z.object({
  analysisId: z.string().min(1).max(100),
  question: z.string().trim().min(3, "Ask a longer question.").max(ASK_QUESTION_MAX_CHARS, `Keep questions under ${ASK_QUESTION_MAX_CHARS} characters.`),
  history: z
    .array(z.object({ question: z.string().max(ASK_QUESTION_MAX_CHARS), answer: z.string().max(4000) }))
    .max(10),
});

/**
 * Simple per-instance limit: 20 questions per user per 10 minutes. It resets
 * when the server restarts; a shared store would be needed for a hard limit.
 */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 20;
const recent = new Map<string, number[]>();
function overLimit(userId: string): boolean {
  const now = Date.now();
  const hits = (recent.get(userId) ?? []).filter((t) => now - t < WINDOW_MS);
  if (hits.length >= MAX_PER_WINDOW) {
    recent.set(userId, hits);
    return true;
  }
  hits.push(now);
  recent.set(userId, hits);
  return false;
}

/** "Ask about this call": answers a question about one of the viewer's completed analyses. Nothing is stored. */
export async function askAboutAnalysis(analysisId: string, question: string, history: AskTurn[]): Promise<AskResult> {
  if (isPreviewMode()) {
    return { status: "error", message: "Ask isn't available in preview. Sign in to ask questions about your own conversations." };
  }
  const user = await getAuthUser();
  if (!user) return { status: "error", message: "Your session has expired. Sign in again to continue." };

  const parsed = InputSchema.safeParse({ analysisId, question, history });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "That question couldn't be sent." };

  if (claudeConfigProblem()) {
    console.error(`[ask] not configured: ${claudeConfigProblem()}`);
    return { status: "error", message: "Ask isn't configured on this server yet." };
  }
  if (overLimit(user.id)) return { status: "error", message: "You've asked a lot of questions in a short time. Try again in a few minutes." };

  // RLS: only the viewer's own analysis is returned.
  const analysis = await getAnalysis(parsed.data.analysisId);
  if (!analysis || analysis.status !== "completed" || !analysis.result) {
    return { status: "error", message: "This analysis isn't available." };
  }

  try {
    const res = await answerQuestion({
      question: parsed.data.question,
      history: parsed.data.history,
      transcript: analysis.transcript,
      result: analysis.result,
    });
    return { status: "ok", answer: res.answer, citations: res.citations, followUps: res.followUps };
  } catch (err) {
    // Sanitized: never the question, transcript, model output or key.
    console.error(err instanceof AnalysisError ? `[ask ${analysis.id}] failed code=${err.code} ${err.diagnostic}` : `[ask ${analysis.id}] failed code=internal`);
    const busy = err instanceof AnalysisError && (err.code === "rate_limited" || err.code === "timeout");
    return { status: "error", message: busy ? "The AI service is busy. Try again in a moment." : "Couldn't answer that right now. Try again." };
  }
}
