"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, FileAudio, FileText, Loader2, Upload, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { canCompress, CompressionError, compressRecording, readDuration } from "@/lib/audio/compress";
import { DocxError, readDocxText } from "@/lib/docx";
import { TRANSCRIPT_MIN_CHARS } from "@/lib/transcript";
import { fileTextToTranscript, truncateTranscript } from "@/lib/transcript-files";
import {
  acceptAttribute,
  classifyFile,
  formatBytes,
  formatDuration,
  MAX_FILES_PER_BATCH,
  RECORDINGS_BUCKET,
  recordingDurationError,
  STORAGE_MAX_BYTES,
} from "@/lib/uploads";
import { cn } from "@/lib/utils";

export type UploadEntry = {
  id: string;
  file: File;
  kind: "recording" | "transcript" | "unknown";
  status: "preparing" | "ready" | "error" | "uploading" | "uploaded";
  /** 0–1 while compressing or uploading. */
  progress: number;
  note?: string;
  error?: string;
  // Recordings
  seconds?: number;
  blob?: Blob;
  contentType?: string;
  compressed?: boolean;
  // Transcript files
  transcript?: string;
  truncated?: boolean;
};

let nextId = 0;

async function readTranscriptFile(file: File, extension: "txt" | "vtt" | "srt" | "docx"): Promise<string> {
  if (extension === "docx") return readDocxText(new Uint8Array(await file.arrayBuffer()));
  return fileTextToTranscript(await file.text(), extension);
}

/**
 * The picked files and their preparation: transcript files are read and
 * converted in the browser; recordings are measured and, when over the 50 MB
 * storage cap, compressed. One file is prepared at a time to keep memory low.
 */
export function useUploadEntries(recordingsEnabled: boolean) {
  const [entries, setEntries] = useState<UploadEntry[]>([]);
  const [limitNote, setLimitNote] = useState<string | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const removed = useRef(new Set<string>());

  const update = useCallback((id: string, patch: Partial<UploadEntry>) => {
    setEntries((list) => list.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  }, []);

  const prepare = useCallback(
    async (entry: UploadEntry) => {
      if (removed.current.has(entry.id)) return;
      const check = classifyFile(entry.file, recordingsEnabled);
      if (!check.ok) return update(entry.id, { status: "error", error: check.error });

      if (check.kind === "transcript") {
        try {
          const raw = await readTranscriptFile(entry.file, check.extension);
          const { text, truncated } = truncateTranscript(raw);
          if (text.length < TRANSCRIPT_MIN_CHARS) {
            return update(entry.id, { status: "error", error: `This file has too little text to analyze (at least ${TRANSCRIPT_MIN_CHARS} characters).` });
          }
          return update(entry.id, {
            status: "ready",
            transcript: text,
            truncated,
            note: `${text.length.toLocaleString("en-US")} characters${truncated ? " · only the first 60,000 will be analyzed" : ""}`,
          });
        } catch (err) {
          return update(entry.id, {
            status: "error",
            error: err instanceof DocxError ? "We couldn't read this Word file. Save it as .docx or .txt and try again." : "We couldn't read this file.",
          });
        }
      }

      // Recording
      try {
        let seconds = entry.file.size <= STORAGE_MAX_BYTES ? await readDuration(entry.file) : null;
        let blob: Blob = entry.file;
        let contentType = check.contentType;
        let compressed = false;
        if (seconds !== null) {
          const tooLong = recordingDurationError(seconds);
          if (tooLong) return update(entry.id, { status: "error", error: tooLong });
        } else {
          // Over 50 MB, or a file the media element can't measure: decode and re-encode.
          if (!(await canCompress())) {
            return update(entry.id, {
              status: "error",
              error:
                entry.file.size > STORAGE_MAX_BYTES
                  ? "Recordings over 50 MB are compressed in the browser, which this browser can't do. Use a current Chrome, Edge, Firefox or Safari, or export a smaller file."
                  : "We couldn't read this recording. Try exporting it as MP3 or M4A.",
            });
          }
          update(entry.id, { note: "Compressing for upload…", progress: 0 });
          const out = await compressRecording(entry.file, (p) => update(entry.id, { progress: p }));
          const tooLong = recordingDurationError(out.seconds);
          if (tooLong) return update(entry.id, { status: "error", error: tooLong, progress: 0 });
          if (out.blob.size > STORAGE_MAX_BYTES) {
            return update(entry.id, { status: "error", error: "Even compressed, this recording is over 50 MB. Trim it or split it into parts.", progress: 0 });
          }
          seconds = out.seconds;
          blob = out.blob;
          contentType = "audio/ogg";
          compressed = true;
        }
        update(entry.id, {
          status: "ready",
          progress: 0,
          seconds,
          blob,
          contentType,
          compressed,
          note: `${formatDuration(seconds)} · ${formatBytes(blob.size)}${compressed ? ` (compressed from ${formatBytes(entry.file.size)})` : ""}`,
        });
      } catch (err) {
        update(entry.id, {
          status: "error",
          progress: 0,
          error: err instanceof CompressionError ? err.message : "We couldn't read this recording. Try exporting it as MP3 or M4A.",
        });
      }
    },
    [recordingsEnabled, update]
  );

  const add = useCallback(
    (files: File[]) => {
      setLimitNote(null);
      setEntries((list) => {
        const room = MAX_FILES_PER_BATCH - list.length;
        if (files.length > room) setLimitNote(`Up to ${MAX_FILES_PER_BATCH} files at a time. ${room > 0 ? `Only the first ${room} were added.` : "Remove one to add another."}`);
        const added = files.slice(0, Math.max(room, 0)).map<UploadEntry>((file) => {
          const check = classifyFile(file, recordingsEnabled);
          return {
            id: `f${++nextId}`,
            file,
            kind: check.ok ? check.kind : "unknown",
            status: check.ok ? "preparing" : "error",
            error: check.ok ? undefined : check.error,
            progress: 0,
          };
        });
        for (const entry of added) if (entry.status === "preparing") queue.current = queue.current.then(() => prepare(entry));
        return [...list, ...added];
      });
    },
    [prepare, recordingsEnabled]
  );

  const remove = useCallback((id: string) => {
    removed.current.add(id);
    setLimitNote(null);
    setEntries((list) => list.filter((e) => e.id !== id));
  }, []);

  const clear = useCallback(() => {
    setEntries((list) => {
      list.forEach((e) => removed.current.add(e.id));
      return [];
    });
    setLimitNote(null);
  }, []);

  return { entries, add, remove, clear, update, limitNote };
}

/** Uploads a file to the private recordings bucket with a signed upload token, reporting progress. */
export function putRecording(path: string, token: string, blob: Blob, contentType: string, onProgress: (fraction: number) => void): Promise<void> {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return new Promise((resolve, reject) => {
    if (!base || !key) return reject(new Error("storage not configured"));
    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", `${base}/storage/v1/object/upload/sign/${RECORDINGS_BUCKET}/${encodedPath}?token=${encodeURIComponent(token)}`);
    xhr.setRequestHeader("apikey", key);
    xhr.setRequestHeader("content-type", contentType);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`upload failed (${xhr.status})`)));
    xhr.onerror = () => reject(new Error("network error"));
    xhr.send(blob);
  });
}

export function UploadPanel({
  entries,
  onAdd,
  onRemove,
  disabled,
  recordingsEnabled,
  limitNote,
  error,
}: {
  entries: UploadEntry[];
  onAdd: (files: File[]) => void;
  onRemove: (id: string) => void;
  disabled?: boolean;
  recordingsEnabled: boolean;
  limitNote?: string | null;
  error?: string;
}) {
  const inputId = useId();
  const [dragging, setDragging] = useState(false);
  const busy = entries.some((e) => e.status === "uploading");

  // Leaving mid-upload would lose the files.
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  const full = entries.length >= MAX_FILES_PER_BATCH;
  const formats = [...(recordingsEnabled ? ["MP3", "M4A", "WAV", "OGG", "FLAC", "AAC"] : []), "TXT", "VTT", "SRT", "DOCX"];
  return (
    <div className="grid gap-3">
      <label
        htmlFor={inputId}
        onDragOver={(e) => {
          if (disabled || full) return;
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled && !full) onAdd(Array.from(e.dataTransfer.files));
        }}
        className={cn(
          "group/drop flex cursor-pointer flex-col items-center gap-2.5 rounded-card border border-dashed border-border-strong bg-muted/40 px-6 py-8 text-center transition-[background-color,border-color] duration-150 ease-out hover:bg-muted has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-solid has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
          dragging && "border-brand bg-brand-subtle",
          (disabled || full) && "pointer-events-none opacity-60",
          error && "border-destructive"
        )}
      >
        <span className="flex size-11 items-center justify-center rounded-full bg-brand-subtle text-brand-text" aria-hidden="true">
          <Upload className="size-5" />
        </span>
        <span className="text-body text-foreground">
          {full ? (
            `${MAX_FILES_PER_BATCH} files added`
          ) : (
            <>
              Drop {recordingsEnabled ? "recordings or transcripts" : "transcripts"} here, or{" "}
              <span className="text-brand-text underline-offset-4 group-hover/drop:underline">browse</span>
            </>
          )}
        </span>
        <span className="flex flex-wrap justify-center gap-1.5" aria-label={`Accepted: ${formats.join(", ")}`}>
          {formats.map((f) => (
            <span key={f} className="rounded-badge border bg-card px-1.5 py-0.5 text-caption text-muted-foreground" aria-hidden="true">
              {f}
            </span>
          ))}
        </span>
        <span className="text-caption text-muted-foreground">
          Up to {MAX_FILES_PER_BATCH} files{recordingsEnabled ? " · 90 min per recording" : ""}
        </span>
        <input
          id={inputId}
          type="file"
          multiple
          accept={acceptAttribute(recordingsEnabled)}
          disabled={disabled || full}
          className="sr-only"
          aria-describedby={error ? `${inputId}-error` : undefined}
          onChange={(e) => {
            onAdd(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
      </label>

      {limitNote && <p className="text-meta text-warning">{limitNote}</p>}
      {error && (
        <p id={`${inputId}-error`} className="text-meta text-destructive-text">
          {error}
        </p>
      )}

      {entries.length > 0 && (
        <ul className="grid gap-2" aria-label="Files to analyze">
          {entries.map((entry) => (
            <UploadRow key={entry.id} entry={entry} disabled={disabled} onRemove={() => onRemove(entry.id)} />
          ))}
        </ul>
      )}
    </div>
  );
}

function UploadRow({ entry, disabled, onRemove }: { entry: UploadEntry; disabled?: boolean; onRemove: () => void }) {
  const Icon = entry.kind === "recording" ? FileAudio : FileText;
  const working = entry.status === "preparing" || entry.status === "uploading";
  const status =
    entry.status === "error"
      ? entry.error
      : entry.status === "uploading"
        ? `Uploading… ${Math.round(entry.progress * 100)}%`
        : entry.status === "uploaded"
          ? "Uploaded"
          : entry.status === "preparing"
            ? (entry.note ?? "Reading…") + (entry.progress > 0 ? ` ${Math.round(entry.progress * 100)}%` : "")
            : (entry.note ?? "Ready");
  return (
    <li className={cn("flex items-center gap-3 rounded-control border bg-background px-3.5 py-2.5", entry.status === "error" && "border-destructive/50")}>
      <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-label text-foreground">{entry.file.name}</p>
        <p className={cn("text-meta text-muted-foreground", entry.status === "error" && "text-destructive-text")} aria-live="polite">
          {status}
        </p>
        {working && entry.progress > 0 && (
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div className="h-full rounded-full bg-brand transition-[width] duration-150 ease-out" style={{ width: `${Math.round(entry.progress * 100)}%` }} />
          </div>
        )}
      </div>
      {working ? (
        <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" aria-label="Working" />
      ) : entry.status === "error" ? (
        <AlertCircle className="size-4 shrink-0 text-destructive-text" aria-hidden="true" />
      ) : (
        <CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden="true" />
      )}
      <Button type="button" variant="ghost" size="icon-sm" onClick={onRemove} disabled={disabled || entry.status === "uploading"} aria-label={`Remove ${entry.file.name}`}>
        <X />
      </Button>
    </li>
  );
}
