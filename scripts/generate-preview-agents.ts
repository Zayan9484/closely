// Regenerates the v2 agent sections (coaching, sentiment, qualification,
// risks, speaker roles) of the preview-mode sample reports by running the
// real pipeline on the fictional sample transcripts in src/lib/samples.ts.
// Only verified output is kept (quotes corrected to the turns they come from).
//
//   npm run preview-agents -- <sample-id>     (one sample per run: each run makes 3 Gemini calls)
//
// Writes src/lib/data/preview-agents.json. Prints counts only.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { runAnalysis } from "@/lib/ai/analyze";
import { geminiConfigProblem } from "@/lib/ai/gemini";
import { getSampleConversation } from "@/lib/samples";

const out = join(import.meta.dirname, "..", "src", "lib", "data", "preview-agents.json");

async function main() {
  const problem = geminiConfigProblem();
  if (problem) throw new Error(`Gemini isn't configured: ${problem}.`);
  const id = process.argv[2];
  const sample = id ? getSampleConversation(id) : undefined;
  if (!sample) throw new Error("Usage: npm run preview-agents -- <sample-id>");

  const { result } = await runAnalysis({
    title: sample.title,
    prospectCompany: sample.prospect.company,
    dealContext: null,
    transcript: sample.transcript,
  });
  if (!result.call_score || !result.sentiment || !result.qualification) {
    throw new Error(`An optional agent failed (${JSON.stringify(result.meta.agents)}); run again.`);
  }

  const all = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : {};
  all[sample.id] = {
    speakers: result.speakers,
    coach: {
      dimensions: result.call_score.dimensions,
      coaching_summary: result.call_score.coaching_summary,
      questions_to_ask: result.questions_to_ask ?? [],
    },
    dynamics: {
      sentiment: result.sentiment,
      key_moments: result.key_moments ?? [],
      qualification: result.qualification,
      risks: result.risks ?? [],
    },
  };
  writeFileSync(out, JSON.stringify(all, null, 2) + "\n");
  console.log(
    `${sample.id}: call score ${result.call_score.score}, ${result.sentiment.segments.length} segments, ` +
      `${result.key_moments?.length} key moments, ${result.risks?.length} risks, quotes ${result.meta.quotes_verified}/${result.meta.quotes_total}`
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : "Unexpected error");
  process.exit(1);
});
