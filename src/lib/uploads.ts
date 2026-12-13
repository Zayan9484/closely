/**
 * Upload rules shared by the browser and the server (pure, unit-tested).
 *
 * Two kinds of file can be uploaded on the New analysis page:
 * - audio recordings, transcribed by AssemblyAI, then analyzed;
 * - transcript files (.txt, .vtt, .srt, .docx), read in the browser.
 * Each file becomes its own analysis and uses one credit.
 */

/** Files per upload. Quota for all of them is checked before anything starts. */
export const MAX_FILES_PER_BATCH = 5;
/** Longest recording accepted, in seconds (90 minutes). */
export const MAX_RECORDING_SECONDS = 90 * 60;
/** Shortest recording worth transcribing, in seconds. */
export const MIN_RECORDING_SECONDS = 30;
/**
 * Largest file stored (the Supabase Free plan's per-file cap, also set on the
 * bucket in migration 0007). Bigger recordings are compressed in the browser.
 */
export const STORAGE_MAX_BYTES = 50 * 1024 * 1024;
/** Largest audio file the browser will try to compress (it is decoded in memory). */
export const COMPRESS_MAX_BYTES = 1024 * 1024 * 1024;
/** Largest transcript file read in the browser. */
export const TRANSCRIPT_FILE_MAX_BYTES = 5 * 1024 * 1024;
export const RECORDINGS_BUCKET = "recordings";

export type UploadKind = "recording" | "transcript";

/** Audio formats accepted, by extension, with the content type stored. */
export const AUDIO_TYPES: Record<string, string> = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  aac: "audio/aac",
  wav: "audio/wav",
  ogg: "audio/ogg",
  opus: "audio/ogg",
  oga: "audio/ogg",
  flac: "audio/flac",
};
export const TRANSCRIPT_EXTENSIONS = ["txt", "vtt", "srt", "docx"] as const;
export type TranscriptExtension = (typeof TRANSCRIPT_EXTENSIONS)[number];
const VIDEO_EXTENSIONS = new Set(["mp4", "mov", "webm", "mkv", "avi", "wmv", "m4v", "mpeg", "mpg"]);

/** The `accept` attribute for the file picker. */
export function acceptAttribute(recordingsEnabled: boolean): string {
  const transcripts = TRANSCRIPT_EXTENSIONS.map((e) => `.${e}`);
  const audio = recordingsEnabled ? Object.keys(AUDIO_TYPES).map((e) => `.${e}`) : [];
  return [...audio, ...transcripts].join(",");
}

export function extensionOf(name: string): string {
  const m = /\.([A-Za-z0-9]{1,8})$/.exec(name.trim());
  return m ? m[1].toLowerCase() : "";
}

/** The file name without its extension, tidied for use as a title. */
export function titleFromFileName(name: string, max = 120): string {
  const base = name.replace(/\.[A-Za-z0-9]{1,8}$/, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
  return (base || "Uploaded conversation").slice(0, max).trim();
}

export type FileCheck =
  | { ok: true; kind: "recording"; contentType: string }
  | { ok: true; kind: "transcript"; extension: TranscriptExtension }
  | { ok: false; error: string };

/** What a picked file is, or why it can't be used. */
export function classifyFile(file: { name: string; size: number }, recordingsEnabled: boolean): FileCheck {
  const ext = extensionOf(file.name);
  if (file.size === 0) return { ok: false, error: "This file is empty." };
  if ((TRANSCRIPT_EXTENSIONS as readonly string[]).includes(ext)) {
    if (file.size > TRANSCRIPT_FILE_MAX_BYTES) return { ok: false, error: "Transcript files can be up to 5 MB." };
    return { ok: true, kind: "transcript", extension: ext as TranscriptExtension };
  }
  if (ext in AUDIO_TYPES) {
    if (!recordingsEnabled) return { ok: false, error: "Recording upload isn't available on this server yet. Upload a transcript instead." };
    if (file.size > COMPRESS_MAX_BYTES) return { ok: false, error: "Recordings can be up to 1 GB. Export a compressed copy (e.g. MP3 or M4A) and try again." };
    return { ok: true, kind: "recording", contentType: AUDIO_TYPES[ext] };
  }
  if (VIDEO_EXTENSIONS.has(ext)) return { ok: false, error: "Video files aren't supported. Upload the audio (e.g. MP3, M4A or WAV) instead." };
  return { ok: false, error: "Unsupported file type. Use an audio recording (MP3, M4A, WAV, OGG, FLAC, AAC) or a transcript (.txt, .vtt, .srt, .docx)." };
}

export function recordingDurationError(seconds: number): string | undefined {
  if (!Number.isFinite(seconds) || seconds <= 0) return "We couldn't read this recording. Try exporting it as MP3 or M4A.";
  if (seconds < MIN_RECORDING_SECONDS) return "This recording is too short to analyze. Use at least 30 seconds of conversation.";
  if (seconds > MAX_RECORDING_SECONDS) return "Recordings can be up to 90 minutes. Trim it or split it into parts.";
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

/** Storage path for a new upload: `<user id>/<random id>.<ext>`. */
export function recordingPath(userId: string, objectId: string, extension: string): string {
  return `${userId}/${objectId}.${extension}`;
}

/** True when `path` is one this user's upload could have been given (never another user's). */
export function isOwnRecordingPath(path: string, userId: string): boolean {
  const ext = Object.keys(AUDIO_TYPES).join("|");
  return new RegExp(`^${UUID}/${UUID}\\.(${ext})$`, "i").test(path) && path.split("/")[0].toLowerCase() === userId.toLowerCase();
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}
