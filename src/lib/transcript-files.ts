/**
 * Turns uploaded transcript files and transcription output into the plain
 * "Speaker: text" format the analysis already accepts (pure, unit-tested;
 * runs in the browser and on the server).
 */

import { TRANSCRIPT_MAX_CHARS } from "@/lib/transcript";
import type { TranscriptExtension } from "@/lib/uploads";

type Line = { speaker: string | null; text: string };

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : whole;
    }
    return ENTITIES[code.toLowerCase()] ?? whole;
  });
}

function normalizeNewlines(text: string): string {
  return text.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
}

/** Joins lines, merging consecutive lines from the same speaker (or unlabelled ones) into one turn. */
function joinLines(lines: Line[]): string {
  const merged: Line[] = [];
  for (const line of lines) {
    const text = line.text.replace(/\s+/g, " ").trim();
    if (!text) continue;
    const last = merged[merged.length - 1];
    if (last && last.speaker === line.speaker) {
      // Caption files often repeat the previous cue's tail: skip exact repeats.
      if (!last.text.endsWith(text)) last.text += ` ${text}`;
    } else {
      merged.push({ speaker: line.speaker, text });
    }
  }
  return merged.map((l) => (l.speaker ? `${l.speaker}: ${l.text}` : l.text)).join("\n");
}

const TIMING = /^(?:\d{1,2}:)?\d{1,2}:\d{2}[.,]\d{1,3}\s+-->\s+(?:\d{1,2}:)?\d{1,2}:\d{2}[.,]\d{1,3}/;
// "Jane Doe: text" inside a caption (Zoom-style). Up to 5 words before the colon.
const INLINE_SPEAKER = /^([^:\n]{1,48}?):\s+(\S.*)$/;
const BRACKET_SPEAKER = /^\[([^\]\n]{1,48})\]\s*(\S.*)$/;

function looksLikeName(label: string): boolean {
  const words = label.trim().split(/\s+/);
  return words.length <= 5 && !/^(https?|note|ps)$/i.test(label.trim()) && !/[.!?]$/.test(label.trim());
}

type CaptionLine = Line & { /** The line without speaker parsing, for when inline labels turn out to be coincidence. */ plain: string; inline: boolean };

function captionLine(raw: string): CaptionLine {
  // WebVTT voice span: <v Jane Doe>text</v> or <v.loud Jane>text
  const voice = /<v(?:\.[\w.-]+)?\s+([^>]+)>/i.exec(raw);
  const text = decodeEntities(raw.replace(/<[^>]*>/g, "")).trim();
  const plain = text.replace(/^-\s+/, "");
  if (voice) return { speaker: decodeEntities(voice[1]).trim(), text, plain, inline: false };
  const bracket = BRACKET_SPEAKER.exec(text);
  if (bracket && looksLikeName(bracket[1])) return { speaker: bracket[1].trim(), text: bracket[2], plain, inline: true };
  const inline = INLINE_SPEAKER.exec(text);
  if (inline && looksLikeName(inline[1])) return { speaker: inline[1].trim(), text: inline[2], plain, inline: true };
  return { speaker: null, text: plain, plain, inline: false };
}

/** Cue text blocks from a WebVTT or SubRip file: each block's lines after its timing line. */
function captionCues(content: string): string[][] {
  const blocks = normalizeNewlines(content).split(/\n\s*\n/);
  const cues: string[][] = [];
  for (const block of blocks) {
    const lines = block.split("\n").map((l) => l.trim());
    const t = lines.findIndex((l) => TIMING.test(l));
    if (t === -1) continue; // header, NOTE, STYLE, REGION or junk
    const text = lines.slice(t + 1).filter(Boolean);
    if (text.length) cues.push(text);
  }
  return cues;
}

/** A WebVTT (.vtt) or SubRip (.srt) caption file as a transcript. */
export function captionsToTranscript(content: string): string {
  const cues = captionCues(content).map((cue) => cue.map(captionLine));
  const all = cues.flat();
  // "Name: text" labels count only when most cues use them, as in Zoom
  // exports; otherwise a colon in an ordinary sentence would invent a speaker.
  const inlineLabelled = all.filter((l) => l.inline).length;
  const useInline = inlineLabelled >= 2 && inlineLabelled / Math.max(cues.length, 1) >= 0.5;
  const lines: Line[] = [];
  for (const cue of cues) {
    let speaker: string | null = null;
    for (const line of cue) {
      const own = line.inline && !useInline ? null : line.speaker;
      // A speaker named on a cue's first line carries over to its other lines.
      if (own) speaker = own;
      lines.push({ speaker: own ?? speaker, text: own || !line.inline ? line.text : line.plain });
    }
  }
  return joinLines(lines);
}

/** Text of a Word document's main part (word/document.xml): one line per paragraph. */
export function docxXmlToText(xml: string): string {
  const body = /<w:body[\s>]([\s\S]*)<\/w:body>/.exec(xml)?.[1] ?? xml;
  const paragraphs = body.split(/<\/w:p>/);
  const out: string[] = [];
  for (const p of paragraphs) {
    let text = "";
    const re = /<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:tab\s*\/>|<w:(?:br|cr)(?:\s[^>]*)?\/>/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(p))) {
      if (m[1] !== undefined) text += decodeEntities(m[1]);
      else if (m[0].startsWith("<w:tab")) text += " ";
      else text += "\n";
    }
    out.push(text.trim());
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** A plain-text transcript, tidied (byte-order mark, line endings). */
export function plainTextToTranscript(content: string): string {
  return normalizeNewlines(content).replace(/\n{3,}/g, "\n\n").trim();
}

/** A transcript file's text content (for .docx, the extracted text) as a transcript. */
export function fileTextToTranscript(content: string, extension: Exclude<TranscriptExtension, "docx">): string {
  if (extension === "vtt" || extension === "srt") return captionsToTranscript(content);
  // A .txt export of captions is still captions.
  if (/^\s*WEBVTT/.test(content) || captionCues(content).length >= 3) return captionsToTranscript(content);
  return plainTextToTranscript(content);
}

/**
 * Keeps the transcript within the analysis limit, cutting at a line break
 * (or a space) so no sentence is split mid-word.
 */
export function truncateTranscript(text: string, max = TRANSCRIPT_MAX_CHARS): { text: string; truncated: boolean } {
  const t = text.trim();
  if (t.length <= max) return { text: t, truncated: false };
  const slice = t.slice(0, max);
  const lineBreak = slice.lastIndexOf("\n");
  const space = slice.lastIndexOf(" ");
  const cut = lineBreak > max * 0.8 ? lineBreak : space > max * 0.8 ? space : max;
  return { text: slice.slice(0, cut).trim(), truncated: true };
}

export type Utterance = { speaker: string; text: string };

/** Transcription output as "Speaker: text" lines; `names` maps a diarization label ("A") to a speaker name. */
export function utterancesToTranscript(utterances: Utterance[], names: Record<string, string> = {}): string {
  return joinLines(utterances.map((u) => ({ speaker: names[u.speaker] ?? `Speaker ${u.speaker}`, text: u.text })));
}

export type SpeakerRole = "rep" | "customer" | "other";

/**
 * Speaker names from roles: "Rep" and "Customer", numbered when a role has
 * more than one speaker ("Customer 1", "Customer 2"); others keep "Speaker X".
 */
export function speakerNamesFromRoles(roles: { label: string; role: SpeakerRole }[]): Record<string, string> {
  const names: Record<string, string> = {};
  for (const role of ["rep", "customer"] as const) {
    const labels = roles.filter((r) => r.role === role).map((r) => r.label);
    const base = role === "rep" ? "Rep" : "Customer";
    labels.forEach((label, i) => (names[label] = labels.length > 1 ? `${base} ${i + 1}` : base));
  }
  return names;
}
