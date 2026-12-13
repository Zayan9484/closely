import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";

import { decryptSecret, encryptSecret, IntegrationKeyError, parseEncryptionKey } from "@/lib/integrations/crypto";
import {
  importedCallRow,
  isImportable,
  listAllPages,
  retellAnalysisNames,
  retellTranscript,
  selectNewCalls,
  syncWindow,
  SYNC_WINDOW_DAYS,
  type RetellCall,
  type RetellPage,
} from "@/lib/integrations/retell-calls";

// --- Transcript conversion -------------------------------------------------

test("transcript_object becomes Rep/Customer/Transfer lines, merging consecutive turns", () => {
  const text = retellTranscript({
    transcript_object: [
      { role: "agent", content: "Hi, this is Sam from Acme." },
      { role: "agent", content: "  Do you have   a minute? " },
      { role: "user", content: "Sure." },
      { role: "tool_call_invocation", content: "lookup()" },
      { role: "user", content: "" },
      { role: "transfer_target", content: "Hello, sales desk." },
      { role: "user", content: "Thanks." },
    ],
    transcript: "Agent: ignored when transcript_object has turns",
  });
  assert.equal(text, "Rep: Hi, this is Sam from Acme. Do you have a minute?\nCustomer: Sure.\nTransfer: Hello, sales desk.\nCustomer: Thanks.");
});

test("the plain transcript is the fallback, with Agent/User relabelled", () => {
  assert.equal(retellTranscript({ transcript: "Agent: Hello there\r\nUser: hi\n\nuser:   ok then " }), "Rep: Hello there\nCustomer: hi\nCustomer: ok then");
  assert.equal(retellTranscript({ transcript_object: [], transcript: null }), "");
  assert.equal(retellTranscript({}), "");
});

// --- Encryption --------------------------------------------------------------

test("API keys round-trip through AES-256-GCM, bound to the user", () => {
  const key = randomBytes(32);
  const secret = "key_0123456789abcdef";
  const stored = encryptSecret(secret, "user-a", key);
  assert.match(stored, /^v1\.[\w-]+\.[\w-]+\.[\w-]+$/);
  assert.ok(!stored.includes(secret));
  assert.notEqual(encryptSecret(secret, "user-a", key), stored, "a fresh IV every time");
  assert.equal(decryptSecret(stored, "user-a", key), secret);
  assert.throws(() => decryptSecret(stored, "user-b", key), IntegrationKeyError, "another user's row doesn't decrypt");
  assert.throws(() => decryptSecret(stored, "user-a", randomBytes(32)), IntegrationKeyError, "a different server key fails");
  const [v, iv, tag, ct] = stored.split(".");
  const flipped = Buffer.from(ct, "base64url");
  flipped[0] ^= 1;
  assert.throws(() => decryptSecret([v, iv, tag, flipped.toString("base64url")].join("."), "user-a", key), IntegrationKeyError, "tampering is detected");
  assert.throws(() => decryptSecret("garbage", "user-a", key), IntegrationKeyError);
});

test("the encryption key must be 32 bytes, as base64 or hex", () => {
  const raw = randomBytes(32);
  assert.deepEqual(parseEncryptionKey(raw.toString("base64")), raw);
  assert.deepEqual(parseEncryptionKey(raw.toString("hex")), raw);
  assert.equal(parseEncryptionKey(randomBytes(16).toString("base64")), null);
  assert.equal(parseEncryptionKey(""), null);
  assert.equal(parseEncryptionKey(undefined), null);
});

// --- Pagination and merge ----------------------------------------------------

const call = (id: string, status = "ended"): RetellCall => ({ call_id: id, call_status: status, start_timestamp: 1_765_000_000_000 });

test("list-calls is paged with the cursor until has_more is false", async () => {
  const pages: Record<string, RetellPage> = {
    start: { items: [call("c1"), call("c2")], has_more: true, pagination_key: "k1" },
    k1: { items: [call("c3")], has_more: true, pagination_key: "k2" },
    k2: { items: [call("c4")], has_more: false, pagination_key: null },
  };
  const keys: (string | null)[] = [];
  const result = await listAllPages(
    async (k) => {
      keys.push(k);
      return pages[k ?? "start"];
    },
    { maxPages: 10 }
  );
  assert.deepEqual(keys, [null, "k1", "k2"]);
  assert.deepEqual(result.items.map((c) => c.call_id), ["c1", "c2", "c3", "c4"]);
  assert.equal(result.complete, true);
});

test("paging stops at the page cap, on a repeated cursor, or when told to", async () => {
  const endless = async (k: string | null): Promise<RetellPage> => ({ items: [call(`c${k ?? 0}`)], has_more: true, pagination_key: String(Number(k ?? 0) + 1) });
  const capped = await listAllPages(endless, { maxPages: 3 });
  assert.equal(capped.items.length, 3);
  assert.equal(capped.complete, false);

  const stuck = await listAllPages(async () => ({ items: [call("x")], has_more: true, pagination_key: "same" }), { maxPages: 10 });
  assert.equal(stuck.items.length, 2, "the same cursor twice ends the loop");

  let n = 0;
  const stopped = await listAllPages(endless, { maxPages: 10, shouldStop: () => ++n > 2 });
  assert.equal(stopped.items.length, 2);
  assert.equal(stopped.complete, false);
});

test("new calls: ended only, not yet imported, each once, capped, in list order", () => {
  const listed = [call("a"), call("b", "ongoing"), call("c"), call("a"), call("d", "error"), call("e"), call("f"), call("", "ended")];
  const picked = selectNewCalls(listed, new Set(["c"]), 2);
  assert.deepEqual(picked.map((c) => c.call_id), ["a", "e"]);
  assert.deepEqual(selectNewCalls(listed, new Set(), 10).map((c) => c.call_id), ["a", "c", "e", "f"]);
  assert.equal(isImportable(call("x", "not_connected")), false);
  assert.equal(isImportable(call("x", "registered")), false);
});

test("a fetched call becomes an imported_calls row; calls without a transcript are skipped", () => {
  const full: RetellCall = {
    call_id: "call_1",
    call_type: "phone_call",
    agent_name: "  Outbound SDR ",
    call_status: "ended",
    start_timestamp: Date.UTC(2026, 11, 14, 10, 32),
    end_timestamp: Date.UTC(2026, 11, 14, 10, 34, 5),
    direction: "outbound",
    from_number: "+14155550100",
    to_number: "+14155550199",
    disconnection_reason: "user_hangup",
    transcript_object: [
      { role: "agent", content: "Hello" },
      { role: "user", content: "Hi" },
    ],
  };
  const row = importedCallRow(full, "user-1");
  assert.deepEqual(row, {
    user_id: "user-1",
    provider: "retell",
    external_id: "call_1",
    agent_name: "Outbound SDR",
    started_at: "2026-12-14T10:32:00.000Z",
    duration_seconds: 125,
    direction: "outbound",
    from_number: "+14155550100",
    to_number: "+14155550199",
    call_status: "ended",
    disconnection_reason: "user_hangup",
    transcript: "Rep: Hello\nCustomer: Hi",
  });
  assert.equal(importedCallRow({ ...full, call_type: "web_call", duration_ms: 61_400 }, "u")?.direction, "web");
  assert.equal(importedCallRow({ ...full, duration_ms: 61_400 }, "u")?.duration_seconds, 61);
  assert.equal(importedCallRow({ ...full, transcript_object: [], transcript: "" }, "u"), null);
  assert.equal(importedCallRow({ ...full, call_status: "ongoing" }, "u"), null);
  assert.equal(importedCallRow({ ...full, start_timestamp: undefined }, "u"), null);
});

test("analysis names say where the call came from", () => {
  const names = retellAnalysisNames({ agentName: "Outbound SDR", startedAt: "2026-12-14T10:32:00.000Z" });
  assert.equal(names.title, "Outbound SDR · Dec 14, 2026, 10:32 UTC");
  assert.equal(names.sourceName, "Retell · Outbound SDR · Dec 14, 2026");
  assert.equal(retellAnalysisNames({ agentName: null, startedAt: "2026-12-14T10:32:00.000Z" }).sourceName, "Retell · Retell agent · Dec 14, 2026");
  assert.ok(retellAnalysisNames({ agentName: "x".repeat(300), startedAt: "2026-12-14T10:32:00.000Z" }).title.length <= 120);
});

test("a sync looks back 90 days", () => {
  const now = new Date("2026-12-14T00:00:00Z");
  const [from, to] = syncWindow(now);
  assert.equal(to, now.getTime());
  assert.equal((to - from) / 86_400_000, SYNC_WINDOW_DAYS);
});
