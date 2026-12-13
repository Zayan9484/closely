import assert from "node:assert/strict";
import { test } from "node:test";
import { deflateRawSync } from "node:zlib";

import { muxOggOpus, oggCrc32, oggPage, opusHead } from "@/lib/audio/ogg-opus";
import { agentConfig } from "@/lib/ai/claude";
import { readDocxText, readZipEntry } from "@/lib/docx";
import {
  captionsToTranscript,
  docxXmlToText,
  fileTextToTranscript,
  speakerNamesFromRoles,
  truncateTranscript,
  utterancesToTranscript,
} from "@/lib/transcript-files";
import {
  acceptAttribute,
  classifyFile,
  formatDuration,
  isOwnRecordingPath,
  MAX_RECORDING_SECONDS,
  recordingDurationError,
  recordingPath,
  titleFromFileName,
} from "@/lib/uploads";
import { effectiveStatus, PROCESSING_STALE_MS, TRANSCRIBING_STALE_MS } from "@/lib/usage";

// --- File rules ------------------------------------------------------------

test("files are classified as recordings, transcripts or refused (video, unknown, empty)", () => {
  assert.deepEqual(classifyFile({ name: "Call.M4A", size: 10 }, true), { ok: true, kind: "recording", contentType: "audio/mp4" });
  assert.deepEqual(classifyFile({ name: "notes.vtt", size: 10 }, true), { ok: true, kind: "transcript", extension: "vtt" });
  assert.equal(classifyFile({ name: "meeting.mp4", size: 10 }, true).ok, false);
  assert.match((classifyFile({ name: "meeting.mov", size: 10 }, true) as { error: string }).error, /Video files aren't supported/);
  assert.equal(classifyFile({ name: "deck.pdf", size: 10 }, true).ok, false);
  assert.equal(classifyFile({ name: "empty.txt", size: 0 }, true).ok, false);
  assert.match((classifyFile({ name: "call.mp3", size: 10 }, false) as { error: string }).error, /isn't available/);
  assert.equal(classifyFile({ name: "huge.txt", size: 6 * 1024 * 1024 }, true).ok, false);
});

test("the picker accepts audio only when recordings are enabled, and never video", () => {
  assert.ok(acceptAttribute(true).includes(".mp3"));
  assert.ok(!acceptAttribute(false).includes(".mp3"));
  assert.ok(acceptAttribute(false).includes(".docx"));
  assert.ok(!/\.mp4|\.mov|\.webm/.test(acceptAttribute(true)));
});

test("recording length must be between 30 s and 90 min", () => {
  assert.equal(recordingDurationError(60), undefined);
  assert.equal(recordingDurationError(MAX_RECORDING_SECONDS), undefined);
  assert.match(recordingDurationError(MAX_RECORDING_SECONDS + 1)!, /90 minutes/);
  assert.match(recordingDurationError(10)!, /too short/);
  assert.match(recordingDurationError(Number.NaN)!, /couldn't read/);
});

test("storage paths belong to one user and can't point elsewhere", () => {
  const user = "11111111-2222-4333-8444-555555555555";
  const other = "99999999-2222-4333-8444-555555555555";
  const object = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
  const path = recordingPath(user, object, "mp3");
  assert.equal(path, `${user}/${object}.mp3`);
  assert.equal(isOwnRecordingPath(path, user), true);
  assert.equal(isOwnRecordingPath(path, other), false);
  assert.equal(isOwnRecordingPath(`${user}/../${other}/${object}.mp3`, user), false);
  assert.equal(isOwnRecordingPath(`${user}/${object}.exe`, user), false);
});

test("titles come from file names; durations format as m:ss or h:mm:ss", () => {
  assert.equal(titleFromFileName("Acme_discovery call.mp3"), "Acme discovery call");
  assert.equal(titleFromFileName(".mp3"), "Uploaded conversation");
  assert.equal(formatDuration(75), "1:15");
  assert.equal(formatDuration(3723), "1:02:03");
});

// --- Transcript files ------------------------------------------------------

test("WebVTT voice tags (Teams) become speaker turns, merged per speaker", () => {
  const vtt = `WEBVTT

NOTE exported

3f2a/12-0
00:00:01.000 --> 00:00:03.000
<v Dana Reyes>Thanks for making time today.</v>

3f2a/13-0
00:00:03.500 --> 00:00:05.000
<v Dana Reyes>Shall we start with your current setup?</v>

00:00:05.500 --> 00:00:09.000
<v Sam Okafor>Sure &amp; happy to. Our contract ends in March.</v>
`;
  assert.equal(
    captionsToTranscript(vtt),
    "Dana Reyes: Thanks for making time today. Shall we start with your current setup?\nSam Okafor: Sure & happy to. Our contract ends in March."
  );
});

test("Zoom-style 'Name: text' captions and SubRip files are parsed", () => {
  const zoom = `WEBVTT

1
00:00:01.000 --> 00:00:02.000
Rep: What prompted this?

2
00:00:02.500 --> 00:00:04.000
Customer: Our renewal is coming up.

3
00:00:04.500 --> 00:00:05.000
Customer: And costs went up.
`;
  assert.equal(captionsToTranscript(zoom), "Rep: What prompted this?\nCustomer: Our renewal is coming up. And costs went up.");

  const srt = `1
00:00:01,000 --> 00:00:02,500
[Alex] Hi there.

2
00:00:03,000 --> 00:00:04,000
[Jo] Hello.
`;
  assert.equal(fileTextToTranscript(srt, "srt"), "Alex: Hi there.\nJo: Hello.");
});

test("a colon in ordinary unlabelled captions doesn't invent a speaker", () => {
  const vtt = `WEBVTT

00:00:01.000 --> 00:00:02.000
So here is the thing: we need it soon

00:00:02.000 --> 00:00:03.000
and the budget is approved

00:00:03.000 --> 00:00:04.000
for next quarter
`;
  assert.equal(captionsToTranscript(vtt), "So here is the thing: we need it soon and the budget is approved for next quarter");
});

test("plain text keeps its lines; a .txt holding captions is parsed as captions", () => {
  assert.equal(fileTextToTranscript("﻿Rep: Hi\r\nCustomer: Hello\r\n\r\n\r\n\r\nRep: Bye", "txt"), "Rep: Hi\nCustomer: Hello\n\nRep: Bye");
  assert.equal(fileTextToTranscript("WEBVTT\n\n00:00:01.000 --> 00:00:02.000\n<v A>Hi</v>\n", "txt"), "A: Hi");
});

test("Word XML paragraphs, runs, tabs and entities become text lines", () => {
  const xml = `<?xml version="1.0"?><w:document><w:body>
<w:p><w:r><w:t>Rep:</w:t></w:r><w:r><w:t xml:space="preserve"> Hello &amp; welcome</w:t></w:r></w:p>
<w:p><w:r><w:t>Customer:</w:t><w:tab/><w:t>Thanks</w:t></w:r></w:p>
<w:sectPr/></w:body></w:document>`;
  assert.equal(docxXmlToText(xml), "Rep: Hello & welcome\nCustomer: Thanks");
});

/** A minimal ZIP archive with one deflated entry, as Word writes them. */
function zipWith(name: string, content: string): Uint8Array {
  const data = Buffer.from(content, "utf8");
  const compressed = deflateRawSync(data);
  const nameBytes = Buffer.from(name, "utf8");
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(8, 8);
  local.writeUInt32LE(compressed.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(nameBytes.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(8, 10);
  central.writeUInt32LE(compressed.length, 20);
  central.writeUInt32LE(data.length, 24);
  central.writeUInt16LE(nameBytes.length, 28);
  central.writeUInt32LE(0, 42);
  const centralOffset = local.length + nameBytes.length + compressed.length;
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(1, 8);
  eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(central.length + nameBytes.length, 12);
  eocd.writeUInt32LE(centralOffset, 16);
  return new Uint8Array(Buffer.concat([local, nameBytes, compressed, central, nameBytes, eocd]));
}

test(".docx text is read from word/document.xml inside the ZIP", async () => {
  const zip = zipWith("word/document.xml", "<w:document><w:body><w:p><w:r><w:t>Rep: It works</w:t></w:r></w:p></w:body></w:document>");
  assert.equal(await readDocxText(zip), "Rep: It works");
  assert.equal(await readZipEntry(zip, "missing.xml"), null);
  await assert.rejects(readDocxText(new Uint8Array(100)), /not a zip/);
});

test("transcripts over the limit are cut at a line break and flagged", () => {
  const line = "Customer: " + "word ".repeat(18) + "\n"; // ~100 chars
  const long = line.repeat(1000);
  const { text, truncated } = truncateTranscript(long, 60_000);
  assert.equal(truncated, true);
  assert.ok(text.length <= 60_000);
  assert.ok(text.endsWith("word"));
  assert.deepEqual(truncateTranscript("short"), { text: "short", truncated: false });
});

test("diarized utterances become Rep/Customer turns; unknown roles keep neutral labels", () => {
  const names = speakerNamesFromRoles([
    { label: "A", role: "rep" },
    { label: "B", role: "customer" },
    { label: "C", role: "customer" },
    { label: "D", role: "other" },
  ]);
  assert.deepEqual(names, { A: "Rep", B: "Customer 1", C: "Customer 2" });
  const text = utterancesToTranscript(
    [
      { speaker: "A", text: "Hi." },
      { speaker: "A", text: "How are you?" },
      { speaker: "B", text: "Good." },
      { speaker: "D", text: "Joining late, sorry." },
    ],
    names
  );
  assert.equal(text, "Rep: Hi. How are you?\nCustomer 1: Good.\nSpeaker D: Joining late, sorry.");
});

// --- Ogg Opus muxer --------------------------------------------------------

test("Ogg CRC-32 matches the standard check value", () => {
  assert.equal(oggCrc32(new TextEncoder().encode("123456789")), 0x89a1897f);
});

test("Ogg pages carry lacing, flags and a valid checksum", () => {
  const packet = new Uint8Array(255).fill(7);
  const page = oggPage({ packets: [packet], granule: 960, serial: 1, sequence: 2, bos: true });
  assert.equal(new TextDecoder().decode(page.subarray(0, 4)), "OggS");
  assert.equal(page[5], 0x02);
  assert.equal(page[26], 2); // 255 bytes → segments [255, 0]
  assert.deepEqual([...page.subarray(27, 29)], [255, 0]);
  const view = new DataView(page.buffer);
  assert.equal(view.getBigUint64(6, true), BigInt(960));
  const stored = view.getUint32(22, true);
  const copy = page.slice();
  new DataView(copy.buffer).setUint32(22, 0, true);
  assert.equal(oggCrc32(copy), stored);
});

test("a muxed Ogg Opus file has OpusHead, OpusTags, then audio ending at the right granule", () => {
  const packets = Array.from({ length: 300 }, () => new Uint8Array(60));
  const pages = muxOggOpus({ packets, durationsUs: packets.map(() => 20_000), channels: 1, inputSampleRate: 16_000 });
  assert.equal(new TextDecoder().decode(pages[0].subarray(28, 36)), "OpusHead");
  assert.equal(new TextDecoder().decode(pages[1].subarray(28, 36)), "OpusTags");
  const last = pages[pages.length - 1];
  assert.equal(last[5] & 0x04, 0x04); // end of stream
  assert.equal(new DataView(last.buffer).getBigUint64(6, true), BigInt(300 * 960));
  const head = opusHead({ channels: 1, inputSampleRate: 16_000 });
  assert.equal(head[9], 1);
  assert.equal(new DataView(head.buffer).getUint32(12, true), 16_000);
});

// --- Usage with transcription stages --------------------------------------

test("recordings waiting for a transcript get 45 minutes; the agents get 5.5 from their start", () => {
  const now = new Date("2026-12-12T10:00:00Z");
  const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();
  const transcribing = { status: "processing", processing_stage: "transcribing", created_at: ago(20 * 60 * 1000) };
  assert.equal(effectiveStatus(transcribing, now), "processing");
  assert.equal(effectiveStatus({ ...transcribing, created_at: ago(TRANSCRIBING_STALE_MS + 1000) }, now), "failed");
  // Created 20 minutes ago (transcription took a while), analysis started 1 minute ago.
  const analyzing = { status: "processing", processing_stage: "analyzing", created_at: ago(20 * 60 * 1000), analysis_started_at: ago(60_000) };
  assert.equal(effectiveStatus(analyzing, now), "processing");
  assert.equal(effectiveStatus({ ...analyzing, analysis_started_at: ago(PROCESSING_STALE_MS + 1000) }, now), "failed");
  // Claimed (transcript being saved) but cut off: the 5.5-minute rule, not 45.
  const claimed = { ...transcribing, analysis_started_at: ago(PROCESSING_STALE_MS + 1000) };
  assert.equal(effectiveStatus(claimed, now), "failed");
});

test("the speaker-naming agent defaults to low effort and ignores the sub-agent effort", () => {
  const saved = process.env.CLAUDE_SUBAGENT_EFFORT;
  process.env.CLAUDE_SUBAGENT_EFFORT = "high";
  try {
    assert.equal(agentConfig("speakers").effort, "low");
    assert.equal(agentConfig("signals").effort, "high");
  } finally {
    if (saved === undefined) delete process.env.CLAUDE_SUBAGENT_EFFORT;
    else process.env.CLAUDE_SUBAGENT_EFFORT = saved;
  }
});
