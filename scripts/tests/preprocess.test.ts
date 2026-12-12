import assert from "node:assert/strict";
import { test } from "node:test";

import { preprocessTranscript, UNKNOWN_SPEAKER } from "@/lib/ai/preprocess";
import { sampleConversations } from "@/lib/samples";

test("splits labelled lines into turns with stable IDs", () => {
  const p = preprocessTranscript("Rep: Hi there, thanks for joining.\r\nCustomer: Happy to be here.\n\nRep: Great.");
  assert.equal(p.speakerLabelsDetected, true);
  assert.deepEqual(
    p.turns.map((t) => [t.id, t.speaker, t.text]),
    [
      ["T1", "Rep", "Hi there, thanks for joining."],
      ["T2", "Customer", "Happy to be here."],
      ["T3", "Rep", "Great."],
    ]
  );
  assert.equal(p.numbered.split("\n")[1], "[T2] Customer: Happy to be here.");
});

test("handles names with a company in parentheses, and timestamps", () => {
  const p = preprocessTranscript("[00:01:05] Priya (Altitude Cloud): Hello.\n00:02 Marcus (Kestrel Freight): Hi Priya.");
  assert.deepEqual(
    p.turns.map((t) => t.speaker),
    ["Priya (Altitude Cloud)", "Marcus (Kestrel Freight)"]
  );
  assert.equal(p.turns[0].text, "Hello.");
});

test("lowercase colon labels and dash labels", () => {
  const p = preprocessTranscript("rep: one two three\ncustomer: four five\nJane Doe - six seven");
  assert.deepEqual(
    p.turns.map((t) => t.speaker),
    ["rep", "customer", "Jane Doe"]
  );
});

test("unlabelled continuation lines join the previous turn", () => {
  const p = preprocessTranscript("Rep: First part\nsecond part of the same turn\nCustomer: Reply");
  assert.equal(p.turns.length, 2);
  assert.equal(p.turns[0].text, "First part second part of the same turn");
});

test("ordinary sentences with a dash are not speakers", () => {
  const p = preprocessTranscript("Rep: Hello\nCustomer: Hi\nSo the issue is this - we need it soon");
  assert.equal(p.turns.length, 2);
  assert.match(p.turns[1].text, /we need it soon/);
});

test("no labels: one turn per paragraph, or per line", () => {
  const paras = preprocessTranscript("First paragraph line one\nline two\n\nSecond paragraph");
  assert.equal(paras.speakerLabelsDetected, false);
  assert.deepEqual(
    paras.turns.map((t) => [t.speaker, t.text]),
    [
      [UNKNOWN_SPEAKER, "First paragraph line one line two"],
      [UNKNOWN_SPEAKER, "Second paragraph"],
    ]
  );
  const lines = preprocessTranscript("one line\nanother line\nthird line");
  assert.equal(lines.turns.length, 3);
});

test("a single coincidental colon does not switch on label mode", () => {
  const p = preprocessTranscript("We met on Tuesday.\nThe plan: ship in March.\nEveryone agreed.\nThen we left.");
  assert.equal(p.speakerLabelsDetected, false);
});

test("normalizes whitespace, CRLF and zero-width characters", () => {
  const zw = String.fromCharCode(0x200b);
  const nbsp = String.fromCharCode(0x00a0);
  const p = preprocessTranscript(`Rep:${nbsp}  Hello${zw}   world\r\n\r\n\r\nCustomer: Yes`);
  assert.equal(p.turns[0].text, "Hello world");
  assert.equal(p.turns.length, 2);
});

test("is deterministic for the bundled samples", () => {
  for (const s of sampleConversations) {
    const a = preprocessTranscript(s.transcript);
    const b = preprocessTranscript(s.transcript);
    assert.deepEqual(a, b);
    assert.equal(a.speakerLabelsDetected, true, s.id);
    assert.equal(a.turns.length, s.transcript.trim().split("\n").length, s.id);
  }
});
