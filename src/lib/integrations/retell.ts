import "server-only";

import type { RetellCall, RetellPage } from "@/lib/integrations/retell-calls";

/**
 * Minimal Retell AI REST client (server-side only; the API key never reaches
 * the browser). Errors carry an HTTP status and a code, never the key or
 * response bodies, so they are safe to log.
 */

const BASE_URL = "https://api.retellai.com";
const LIST_TIMEOUT_MS = 20_000;
const GET_TIMEOUT_MS = 15_000;

export type RetellErrorCode = "unauthorized" | "forbidden" | "not_found" | "rate_limited" | "unavailable" | "bad_response";

export class RetellError extends Error {
  readonly code: RetellErrorCode;
  readonly status: number | null;
  constructor(code: RetellErrorCode, status: number | null) {
    super(`retell ${code}${status ? ` status=${status}` : ""}`);
    this.code = code;
    this.status = status;
    this.name = "RetellError";
  }
}

function codeFor(status: number): RetellErrorCode {
  if (status === 401) return "unauthorized";
  if (status === 403) return "forbidden";
  if (status === 404) return "not_found";
  if (status === 429) return "rate_limited";
  return status >= 500 ? "unavailable" : "bad_response";
}

async function request<T>(apiKey: string, path: string, init: { method: "GET" | "POST"; body?: unknown; timeoutMs: number }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method: init.method,
      headers: { Authorization: `Bearer ${apiKey}`, ...(init.body ? { "Content-Type": "application/json" } : {}) },
      body: init.body ? JSON.stringify(init.body) : undefined,
      signal: AbortSignal.timeout(init.timeoutMs),
      cache: "no-store",
    });
  } catch {
    throw new RetellError("unavailable", null);
  }
  if (!res.ok) {
    await res.body?.cancel().catch(() => {});
    throw new RetellError(codeFor(res.status), res.status);
  }
  try {
    return (await res.json()) as T;
  } catch {
    throw new RetellError("bad_response", res.status);
  }
}

/** Retries once after a short pause when Retell rate-limits or is briefly unavailable. */
async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof RetellError && (err.code === "rate_limited" || err.code === "unavailable")) {
      await new Promise((r) => setTimeout(r, 1500));
      return fn();
    }
    throw err;
  }
}

/** One page of ended calls started in [from, to] (epoch ms), newest first. List items have no transcript. */
export async function listCalls(
  apiKey: string,
  opts: { from: number; to: number; limit: number; paginationKey?: string | null }
): Promise<RetellPage> {
  const page = await withRetry(() =>
    request<Partial<RetellPage>>(apiKey, "/v3/list-calls", {
      method: "POST",
      timeoutMs: LIST_TIMEOUT_MS,
      body: {
        filter_criteria: {
          call_status: { type: "enum", op: "in", value: ["ended"] },
          start_timestamp: { type: "range", op: "bt", value: [opts.from, opts.to] },
        },
        sort_order: "descending",
        limit: opts.limit,
        ...(opts.paginationKey ? { pagination_key: opts.paginationKey } : {}),
      },
    })
  );
  if (!page || !Array.isArray(page.items)) throw new RetellError("bad_response", null);
  return { items: page.items, has_more: page.has_more === true, pagination_key: page.pagination_key ?? null };
}

/** Checks a key by listing one call. Throws RetellError when Retell refuses it. */
export async function verifyApiKey(apiKey: string): Promise<void> {
  const now = Date.now();
  await listCalls(apiKey, { from: now - 365 * 24 * 60 * 60 * 1000, to: now, limit: 1 });
}

/** One call with its transcript. */
export async function getCall(apiKey: string, callId: string): Promise<RetellCall> {
  const call = await withRetry(() =>
    request<RetellCall>(apiKey, `/v2/get-call/${encodeURIComponent(callId)}`, { method: "GET", timeoutMs: GET_TIMEOUT_MS })
  );
  if (!call || typeof call.call_id !== "string") throw new RetellError("bad_response", null);
  return call;
}
