// Run: node --test scripts/tests/
// Plain node:test (Node 24 runs TypeScript directly); no test framework needed.
import assert from "node:assert/strict";
import { test } from "node:test";

import { DEFAULT_AFTER_LOGIN, safeRedirectPath } from "../../src/lib/safe-redirect.ts";

const ORIGIN = "https://app.callproof.test";

test("keeps same-origin relative paths", () => {
  assert.equal(safeRedirectPath("/analyses/123?tab=1#x"), "/analyses/123?tab=1#x");
  assert.equal(safeRedirectPath("/dashboard"), "/dashboard");
});

test("falls back on empty input", () => {
  assert.equal(safeRedirectPath(null), DEFAULT_AFTER_LOGIN);
  assert.equal(safeRedirectPath(""), DEFAULT_AFTER_LOGIN);
  assert.equal(safeRedirectPath("   "), DEFAULT_AFTER_LOGIN);
});

test("rejects open-redirect tricks", () => {
  for (const bad of [
    "//evil.com",
    "//evil.com/dashboard",
    "/\\evil.com",
    "\\\\evil.com",
    "https://evil.com",
    "http://evil.com/dashboard",
    "javascript:alert(1)",
    "data:text/html,hi",
    "evil.com",
    "dashboard",
    " //evil.com",
  ]) {
    assert.equal(safeRedirectPath(bad), DEFAULT_AFTER_LOGIN, bad);
    assert.equal(safeRedirectPath(bad, { allowedOrigin: ORIGIN }), DEFAULT_AFTER_LOGIN, `${bad} (with origin)`);
  }
});

test("accepts absolute URLs only on the allowed origin", () => {
  assert.equal(safeRedirectPath(`${ORIGIN}/reset-password`, { allowedOrigin: ORIGIN }), "/reset-password");
  assert.equal(safeRedirectPath(`${ORIGIN}/dashboard`), DEFAULT_AFTER_LOGIN);
  assert.equal(
    safeRedirectPath("https://app.callproof.test.evil.com/x", { allowedOrigin: ORIGIN }),
    DEFAULT_AFTER_LOGIN
  );
});

test("never redirects back into /auth/ handlers", () => {
  assert.equal(safeRedirectPath("/auth/confirm?token_hash=x"), DEFAULT_AFTER_LOGIN);
});

test("custom fallback", () => {
  assert.equal(safeRedirectPath("//evil.com", { fallback: "/reset-password" }), "/reset-password");
});
