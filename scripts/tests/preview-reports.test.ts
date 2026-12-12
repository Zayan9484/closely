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
  }
});
