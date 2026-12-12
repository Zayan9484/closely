// Runs the analysis pipeline (preprocess → Claude agents → verification) on the
// fixture transcripts and prints verification stats. Nothing is written to
// the database, and no transcript text or model output is printed.
//
//   npm run fixtures            (reads ANTHROPIC_API_KEY and optional CLAUDE_* settings from .env.local)
//   npm run fixtures -- 01      (only fixtures whose file name contains "01")
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { runAnalysis } from "@/lib/ai/analyze";
import { claudeConfigProblem } from "@/lib/ai/claude";

const dir = join(import.meta.dirname, "..", "fixtures", "transcripts");

async function main() {
  const problem = claudeConfigProblem();
  if (problem) {
    console.error(`Claude isn't configured: ${problem}. Check .env.local.`);
    process.exit(1);
  }

  const filter = process.argv[2];
  const files = readdirSync(dir)
    .filter((f) => f.endsWith(".txt") && (!filter || f.includes(filter)))
    .sort();
  for (const file of files) {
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
      console.log(`  agents: ${JSON.stringify(result.meta.agents ?? {})}`);
      if (result.call_score) {
        const dims = Object.entries(result.call_score.dimensions).map(([k, d]) => `${k}=${d.score}`).join(" ");
        console.log(`  call score: ${result.call_score.score} · ${dims} · questions to ask: ${result.questions_to_ask?.length ?? 0}`);
      }
      if (result.sentiment) {
        const seg = result.sentiment.segments.map((x) => `${x.start_turn}-${x.end_turn}:${x.score}`).join(" ");
        console.log(`  sentiment: ${result.sentiment.overall} · outcome ${result.sentiment.outcome} · segments ${seg}`);
        const q = result.qualification!;
        console.log(`  BANT: B=${q.budget.status} A=${q.authority.status} N=${q.need.status} T=${q.timeline.status} · key moments ${result.key_moments?.length} · risks ${result.risks?.map((r) => r.severity).join(",")}`);
      }
      if (result.metrics) {
        const roles = result.metrics.speakers.map((x) => `${x.role}:${x.words}w/${x.questions}q`).join(" ");
        console.log(`  metrics: ${result.metrics.total_turns} turns ~${result.metrics.estimated_minutes} min · talk share ${JSON.stringify(result.metrics.talk_share)} · ${roles}`);
      }
      if (result.domain) {
        const cov = result.domain.coverage.map((c) => `${c.topic_id}=${c.status[0]}`).join(" ");
        console.log(`  domain: ${result.domain.domain} · ${cov} · talking points ${result.domain.talking_points.length}`);
      }
      console.log(`  questions: ${result.customer_questions?.map((q) => q.status).join(",") || "none"} · stakeholders: ${result.stakeholders?.map((p) => `${p.buying_role}/${p.stance}`).join(", ") || "none"}`);
      if (result.brief) {
        console.log(`  brief: outlook ${result.brief.outlook.label} · stage ${result.brief.crm.stage} · priorities ${result.brief.priorities.length} · watch-outs ${result.brief.watch_outs.length}`);
      }
      if (result.competitor_mentions.length) {
        console.log(`  competitors named: ${result.competitor_mentions.map((c) => c.competitor).join(", ")}`);
      }
    } catch (err) {
      const e = err as { code?: string; diagnostic?: string };
      console.log(`  status: failed (${e.code ?? "internal"}) after ${((Date.now() - started) / 1000).toFixed(1)}s`);
      if (e.diagnostic) console.log(`  detail: ${e.diagnostic}`);
      process.exitCode = 1;
    }
  }
}

main();
