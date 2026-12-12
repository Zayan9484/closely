import assert from "node:assert/strict";
import { test } from "node:test";

import { AnalysisResultSchema } from "@/lib/ai/schema";
import { getPreviewReport, PREVIEW_REPORT_SAMPLE_IDS } from "@/lib/data/preview-reports";

test("every preview sample report verifies completely", () => {
  assert.equal(PREVIEW_REPORT_SAMPLE_IDS.length, 3);
  for (const id of PREVIEW_REPORT_SAMPLE_IDS) {
    const report = getPreviewReport(id);
    assert.ok(report, id);
    const { meta } = report.result;
    assert.ok(meta.quotes_total > 0, id);
    assert.equal(meta.quotes_verified, meta.quotes_total, `${id}: every quote must be verbatim`);
    assert.equal(meta.quotes_relocated, 0, `${id}: every quote must cite the right turn`);
    assert.equal(meta.findings_downgraded, 0, id);
    assert.equal(meta.competitors_dropped, 0, id);
    assert.equal(AnalysisResultSchema.safeParse(report.result).success, true, id);
    // v2 sections are present so preview mode shows the full report.
    const r = report.result;
    assert.deepEqual(r.meta.agents, { deal: "ok", coach: "ok", dynamics: "ok", domain: "ok", lead: "ok" }, id);
    assert.ok(r.call_score && r.sentiment && r.qualification && r.risks && r.metrics?.talk_share, id);
    assert.ok(r.domain && r.brief && r.stakeholders, `${id}: domain, brief and stakeholders`);
    assert.ok(r.sentiment.segments.length >= 3, `${id}: segments`);
    assert.ok((r.key_moments?.length ?? 0) > 0, `${id}: key moments`);
  }
});
