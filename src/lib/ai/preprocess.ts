/**
 * Transcript preprocessing (pure, deterministic, unit-tested).
 *
 * Splits a pasted transcript into turns with stable IDs (T1…Tn). The same
 * function runs when an analysis is created and when a report is displayed,
 * so turn IDs always line up with the stored evidence.
 */

export type Turn = {
  id: string; // "T1", "T2", …
  speaker: string; // detected label, or "Unknown"
  text: string;
};

export type PreprocessedTranscript = {
  turns: Turn[];
  speakerLabelsDetected: boolean;
  /** What the model sees: one turn per line, "[T12] Speaker: text". */
  numbered: string;
};

export const UNKNOWN_SPEAKER = "Unknown";

// Optional leading timestamp: "[00:01:23]", "00:01", "(12:05)", "12:05 -".
const TIMESTAMP = /^[[(]?\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d+)?[\])]?\s*[-–—]?\s*/;
// "Name:", "name (Company):", "SPEAKER 1:" — up to 6 words, any case, colon separator.
const SPEAKER_COLON = /^([A-Za-z0-9][\w'’.&-]*(?:[ \t]+(?:[A-Za-z0-9][\w'’.&-]*|\([^()\n]{1,40}\))){0,5})[ \t]*:[ \t]+(\S.*)$/;
// "Jane O'Neil - text": dash separator only after Capitalized words, so ordinary
// sentences ("So the issue is this - we need…") aren't mistaken for speakers.
const SPEAKER_DASH = /^([A-Z][\w'’.&-]*(?:[ \t]+(?:[A-Z][\w'’.&-]*|\([^()\n]{1,40}\))){0,3})[ \t]+[-–—][ \t]+(\S.*)$/;
// Labels that are clearly not speakers.
const NOT_SPEAKERS = new Set(["note", "notes", "http", "https", "re", "subject", "ps", "p.s", "nb", "agenda"]);

const chars = (...codes: number[]) => codes.map((c) => String.fromCharCode(c)).join("");
/** No-break and figure/narrow spaces, normalized to a plain space. */
const NBSP_LIKE = new RegExp(`[${chars(0x00a0, 0x2007, 0x202f)}]`, "g");
/** Zero-width space/joiners and byte-order mark, removed. */
const ZERO_WIDTH = new RegExp(`[${chars(0x200b, 0x200c, 0x200d, 0xfeff)}]`, "g");

export function normalizeTranscript(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(NBSP_LIKE, " ")
    .replace(ZERO_WIDTH, "")
    .replace(/[ \t]+/g, " ")
    .split("\n")
    .map((line) => line.trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function parseSpeakerLine(line: string): { speaker: string; text: string } | null {
  const withoutTime = line.replace(TIMESTAMP, "");
  const m = SPEAKER_COLON.exec(withoutTime) ?? SPEAKER_DASH.exec(withoutTime);
  if (!m) return null;
  const speaker = m[1].trim();
  if (speaker.length > 48 || NOT_SPEAKERS.has(speaker.toLowerCase())) return null;
  return { speaker, text: m[2].trim() };
}

export function preprocessTranscript(raw: string): PreprocessedTranscript {
  const lines = normalizeTranscript(raw).split("\n");
  const parsed = lines.map((line) => (line ? parseSpeakerLine(line) : null));
  const nonEmpty = lines.filter(Boolean).length;
  const labelled = parsed.filter(Boolean).length;
  // Treat labels as real only if they're used consistently, not by coincidence.
  const speakerLabelsDetected = labelled >= 2 && labelled / Math.max(nonEmpty, 1) >= 0.5;

  const turns: Turn[] = [];
  const push = (speaker: string, text: string) =>
    turns.push({ id: `T${turns.length + 1}`, speaker, text });

  if (speakerLabelsDetected) {
    lines.forEach((line, i) => {
      if (!line) return;
      const p = parsed[i];
      if (p) push(p.speaker, p.text);
      else if (turns.length) turns[turns.length - 1].text += ` ${line.replace(TIMESTAMP, "")}`;
      else push(UNKNOWN_SPEAKER, line);
    });
  } else if (lines.some((l) => !l)) {
    // No reliable labels, but blank lines separate paragraphs: one turn per paragraph.
    let buffer: string[] = [];
    const flush = () => {
      if (buffer.length) push(UNKNOWN_SPEAKER, buffer.join(" "));
      buffer = [];
    };
    for (const line of lines) {
      if (line) buffer.push(line);
      else flush();
    }
    flush();
  } else {
    // No labels and no paragraphs: one turn per line.
    for (const line of lines) push(UNKNOWN_SPEAKER, line);
  }

  const numbered = turns.map((t) => `[${t.id}] ${t.speaker}: ${t.text}`).join("\n");
  return { turns, speakerLabelsDetected, numbered };
}
