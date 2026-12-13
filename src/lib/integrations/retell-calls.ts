/**
 * Retell call data → Closely (pure, unit-tested). Retell's agents are the
 * seller, so the agent is "Rep" and the person on the line is "Customer".
 */

import { TITLE_MAX_CHARS } from "@/lib/transcript";

export type RetellUtterance = { role?: unknown; content?: unknown };

/** The fields Closely reads from Retell's call object (list items omit the transcript). */
export type RetellCall = {
  call_id: string;
  call_type?: string;
  agent_id?: string;
  agent_name?: string | null;
  call_status?: string;
  start_timestamp?: number;
  end_timestamp?: number;
  duration_ms?: number;
  direction?: string;
  from_number?: string | null;
  to_number?: string | null;
  disconnection_reason?: string | null;
  transcript?: string | null;
  transcript_object?: RetellUtterance[] | null;
};

export type RetellPage = { items: RetellCall[]; has_more: boolean; pagination_key?: string | null };

/** One sync looks this far back. */
export const SYNC_WINDOW_DAYS = 90;
/** At most this many new calls are imported per sync. */
export const SYNC_MAX_CALLS = 200;
/** List pages per sync (1,000 calls each). */
export const SYNC_MAX_PAGES = 10;
export const LIST_PAGE_SIZE = 1000;
/** Calls analyzed per Analyze click. They run in parallel within one 300 s request. */
export const MAX_CALLS_PER_RUN = 10;
/** Stored transcripts are capped; analysis uses the first 60,000 characters. */
export const IMPORTED_TRANSCRIPT_MAX_CHARS = 200_000;

const SPEAKERS: Record<string, string> = { agent: "Rep", user: "Customer", transfer_target: "Transfer" };

function clean(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/**
 * Retell's transcript as "Speaker: text" lines. Uses transcript_object
 * (agent → Rep, user → Customer, transfer_target → Transfer), merging
 * consecutive turns by the same speaker. Falls back to the plain
 * `transcript` ("Agent: …" / "User: …" lines). Empty when there is none.
 */
export function retellTranscript(call: Pick<RetellCall, "transcript" | "transcript_object">): string {
  const turns: { speaker: string; text: string }[] = [];
  for (const u of Array.isArray(call.transcript_object) ? call.transcript_object : []) {
    const speaker = typeof u?.role === "string" ? SPEAKERS[u.role] : undefined;
    const text = typeof u?.content === "string" ? clean(u.content) : "";
    if (!speaker || !text) continue;
    const last = turns[turns.length - 1];
    if (last?.speaker === speaker) last.text += ` ${text}`;
    else turns.push({ speaker, text });
  }
  if (turns.length) return turns.map((t) => `${t.speaker}: ${t.text}`).join("\n");

  if (typeof call.transcript !== "string") return "";
  return call.transcript
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => clean(line).replace(/^(agent|user|transfer[_ ]target)\s*:/i, (_, role: string) => `${SPEAKERS[role.toLowerCase().replace(" ", "_")]}:`))
    .filter(Boolean)
    .join("\n");
}

/** Ended calls only: ongoing, unconnected, registered and errored calls are skipped. */
export function isImportable(call: Pick<RetellCall, "call_id" | "call_status">): boolean {
  return typeof call.call_id === "string" && call.call_id.length > 0 && call.call_id.length <= 200 && call.call_status === "ended";
}

/**
 * The calls to fetch: ended, not yet imported, each once, newest first as
 * listed, at most `cap`.
 */
export function selectNewCalls(listed: RetellCall[], known: ReadonlySet<string>, cap: number): RetellCall[] {
  const seen = new Set<string>();
  const out: RetellCall[] = [];
  for (const call of listed) {
    if (out.length >= cap) break;
    if (!isImportable(call) || known.has(call.call_id) || seen.has(call.call_id)) continue;
    seen.add(call.call_id);
    out.push(call);
  }
  return out;
}

/**
 * Pages through list-calls with the cursor until there are no more pages,
 * the page limit is hit, or `shouldStop` says so. Returns every item and
 * whether calls were left unlisted.
 */
export async function listAllPages(
  fetchPage: (paginationKey: string | null) => Promise<RetellPage>,
  opts: { maxPages: number; shouldStop?: () => boolean }
): Promise<{ items: RetellCall[]; complete: boolean }> {
  const items: RetellCall[] = [];
  let key: string | null = null;
  for (let page = 0; page < opts.maxPages; page++) {
    if (opts.shouldStop?.()) return { items, complete: false };
    const res = await fetchPage(key);
    items.push(...(Array.isArray(res.items) ? res.items : []));
    if (!res.has_more || !res.pagination_key || res.pagination_key === key) return { items, complete: true };
    key = res.pagination_key;
  }
  return { items, complete: false };
}

/** [from, to] in epoch ms for a sync at `now`. */
export function syncWindow(now: Date): [number, number] {
  return [now.getTime() - SYNC_WINDOW_DAYS * 24 * 60 * 60 * 1000, now.getTime()];
}

export type ImportedCallInsert = {
  user_id: string;
  provider: "retell";
  external_id: string;
  agent_name: string | null;
  started_at: string;
  duration_seconds: number | null;
  direction: "inbound" | "outbound" | "web" | null;
  from_number: string | null;
  to_number: string | null;
  call_status: string | null;
  disconnection_reason: string | null;
  transcript: string;
};

function text(value: unknown, max: number): string | null {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null;
}

/** The imported_calls row for a fetched call, or null when it has no usable transcript. */
export function importedCallRow(call: RetellCall, userId: string): ImportedCallInsert | null {
  if (!isImportable(call) || typeof call.start_timestamp !== "number" || !Number.isFinite(call.start_timestamp)) return null;
  const transcript = retellTranscript(call).slice(0, IMPORTED_TRANSCRIPT_MAX_CHARS);
  if (!transcript) return null;
  const durationMs =
    typeof call.duration_ms === "number"
      ? call.duration_ms
      : typeof call.end_timestamp === "number"
        ? call.end_timestamp - call.start_timestamp
        : null;
  const direction =
    call.call_type === "web_call" ? "web" : call.direction === "inbound" || call.direction === "outbound" ? call.direction : null;
  return {
    user_id: userId,
    provider: "retell",
    external_id: call.call_id,
    agent_name: text(call.agent_name, 200),
    started_at: new Date(call.start_timestamp).toISOString(),
    duration_seconds: durationMs !== null && durationMs >= 0 ? Math.min(Math.round(durationMs / 1000), 86400) : null,
    direction,
    from_number: text(call.from_number, 40),
    to_number: text(call.to_number, 40),
    call_status: text(call.call_status, 40),
    disconnection_reason: text(call.disconnection_reason, 100),
    transcript,
  };
}

/** "Dec 14, 2026, 10:32 UTC" */
export function formatCallTime(iso: string): string {
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(d);
  const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }).format(d);
  return `${date}, ${time} UTC`;
}

/** Analysis title and source label for an imported call. */
export function retellAnalysisNames(call: { agentName: string | null; startedAt: string }): { title: string; sourceName: string } {
  const agent = call.agentName?.trim() || "Retell agent";
  const when = formatCallTime(call.startedAt);
  return {
    title: `${agent} · ${when}`.slice(0, TITLE_MAX_CHARS).trim(),
    sourceName: `Retell · ${agent} · ${when.replace(/, \d{2}:\d{2} UTC$/, "")}`.slice(0, 255),
  };
}
