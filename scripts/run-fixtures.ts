// Runs the analysis pipeline (preprocess → Gemini → verification) on the
// fixture transcripts and prints verification stats. Nothing is written to
// the database, and no transcript text or model output is printed.
//
//   npm run fixtures            (reads GEMINI_API_KEY and GEMINI_MODEL from .env.local)
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { runAnalysis } from "@/lib/ai/analyze";
import { getGeminiConfig } from "@/lib/ai/gemini";

const dir = join(import.meta.dirname, "..", "fixtures", "transcripts");

async function main() {
  if (!getGeminiConfig()) {
    console.error("Set GEMINI_API_KEY and GEMINI_MODEL in .env.local first.");
    process.exit(1);
  }

  for (const file of readdirSync(dir).filter((f) => f.endsWith(".txt")).sort()) {
    const transcript = readFileSync(join(dir, file), "utf8");
    const started = Date.now();
    process.stdout.write(`\n${file}\n`);
    try {
      const { result, model } = await runAnalysis({
        title: file.replace(/\.txt$/, ""),
        prospectCompany: null,
        dealContext: null,
        transcript,
      });
      const m = result.meta;
      const findings = {
        needs: result.customer_needs.length,
        pains: result.pain_points.length,
        signals: result.buying_signals.length,
        objections: result.objections.length,
        missed: result.missed_opportunities.length,
        competitors: result.competitor_mentions.length,
        next_steps: result.next_steps.length,
      };
      const inferred = [
        ...result.customer_needs,
        ...result.pain_points,
        ...result.buying_signals,
        ...result.objections,
        ...result.missed_opportunities,
      ].filter((f) => f.basis === "inferred").length;
      console.log(`  status: completed in ${((Date.now() - started) / 1000).toFixed(1)}s (${model})`);
      console.log(`  quotes: ${m.quotes_verified}/${m.quotes_total} verified, ${m.quotes_relocated} relocated`);
      console.log(`  downgraded to inferred: ${m.findings_downgraded} · competitors dropped: ${m.competitors_dropped}`);
      console.log(`  findings: ${JSON.stringify(findings)} · inferred total: ${inferred}`);
      console.log(`  interest: ${result.interest.score} (${result.interest.level})`);
      console.log(`  data quality: ${result.data_quality.transcript_quality} · labels detected: ${result.data_quality.speaker_labels_detected}`);
      if (result.competitor_mentions.length) {
        console.log(`  competitors named: ${result.competitor_mentions.map((c) => c.competitor).join(", ")}`);
      }
    } catch (err) {
      const code = (err as { code?: string }).code ?? "internal";
      console.log(`  status: failed (${code}) after ${((Date.now() - started) / 1000).toFixed(1)}s`);
    }
  }
}

main();
