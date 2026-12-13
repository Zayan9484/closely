// Live end-to-end checks against a running Closely server (real mode).
//
//   npm run live-check -- <check> [--url http://localhost:3000]
//
// Checks:
//   smoke         no credentials needed: a signed-out direct Server Action call is refused
//   user-a        user A's analyses show on the dashboard, history and report pages
//   quota         user B: the 4th analysis in a month is blocked server-side
//                 (page and direct Server Action call); test rows are deleted after
//   invalid-key   user B: run against a server started with an invalid
//                 ANTHROPIC_API_KEY; the analysis must fail cleanly without using credit
//   analyze       user B: one real analysis end to end (Claude agents, report,
//                 dashboard, history); the test row is deleted after
//
// Credentials come from .env.local (RLS_TEST_A_EMAIL / _PASSWORD,
// RLS_TEST_B_EMAIL / _PASSWORD). Sessions are created in memory and only
// sent to the server under test. Nothing secret is printed: no passwords,
// tokens, keys, transcript text or model output.
//
// The Server Action is called the way the browser calls it: POST to the page
// with a `Next-Action` header and a React-encoded (prevState, formData) body.
// Action IDs are read from the production build (.next), so run this against
// `npm run build && npx next start`.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

// React's reply encoder, as bundled with Next.js (no type declarations ship for it).
const { encodeReply } = createRequire(import.meta.url)("next/dist/compiled/react-server-dom-turbopack/client.node.js") as {
  encodeReply: (value: unknown) => Promise<FormData | string>;
};

const args = process.argv.slice(2);
const check = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--url");
const urlFlag = args.indexOf("--url");
const baseUrl = (urlFlag >= 0 && args[urlFlag + 1] ? args[urlFlag + 1] : "http://localhost:3000").replace(/\/$/, "");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const secretKey = process.env.SUPABASE_SECRET_KEY!;

let failures = 0;
function result(label: string, ok: boolean, detail = "") {
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? `  (${detail})` : ""}`);
}

/** Signs in with the publishable key and returns the auth cookies as a Cookie header. Never printed. */
async function sessionCookie(who: "A" | "B"): Promise<{ cookie: string; userId: string }> {
  const email = process.env[`RLS_TEST_${who}_EMAIL`];
  const password = process.env[`RLS_TEST_${who}_PASSWORD`];
  if (!email || !password) throw new Error(`Missing RLS_TEST_${who}_EMAIL or RLS_TEST_${who}_PASSWORD in .env.local`);
  const jar = new Map<string, string>();
  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (cookies) => cookies.forEach(({ name, value }) => (value ? jar.set(name, value) : jar.delete(name))),
    },
  });
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) throw new Error(`Couldn't sign in test user ${who} (${error?.code ?? "no user"})`);
  return { cookie: [...jar].map(([n, v]) => `${n}=${v}`).join("; "), userId: data.user.id };
}

function admin() {
  return createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function page(path: string, cookie: string) {
  const res = await fetch(`${baseUrl}${path}`, { headers: { cookie }, redirect: "manual" });
  return { status: res.status, location: res.headers.get("location"), html: await res.text() };
}

const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(baseUrl);
const remoteActionIds = new Map<string, string>();

/**
 * A Server Action's id. Every build has its own ids, so against a deployed
 * server they're read from that server's client JavaScript (the page that
 * uses the action, fetched with the session); locally from .next's manifest.
 */
async function actionId(exportedName: string, cookie?: string): Promise<string> {
  if (!isLocal) {
    const cached = remoteActionIds.get(exportedName);
    if (cached) return cached;
    // Signed out the proxy redirects before the id is resolved, so any well-formed id will do.
    if (!cookie) return "0".repeat(42);
    const html = await (await fetch(`${baseUrl}/analyses/new`, { headers: { cookie } })).text();
    const chunks = [...new Set(html.match(/\/_next\/static\/[^"' ]+?\.js/g) ?? [])];
    for (const chunk of chunks) {
      const js = await (await fetch(`${baseUrl}${chunk}`)).text();
      const m = js.match(new RegExp(`createServerReference\\)\\("([0-9a-f]{40,})",[^)]*?"${exportedName}"\\)`));
      if (m) {
        remoteActionIds.set(exportedName, m[1]);
        return m[1];
      }
    }
    throw new Error(`No Server Action named ${exportedName} found in ${baseUrl}'s client bundles.`);
  }
  const manifest = JSON.parse(readFileSync(join(process.cwd(), ".next", "server", "server-reference-manifest.json"), "utf8"));
  for (const [id, entry] of Object.entries(manifest.node ?? {})) {
    if ((entry as { exportedName?: string }).exportedName === exportedName) return id;
  }
  throw new Error(`No Server Action named ${exportedName} in .next. Run a production build first.`);
}

/** Calls createAnalysis directly, as the browser would. Returns the raw response text and redirect target. */
async function callCreateAnalysis(cookie: string, fields: Record<string, string>) {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.set(k, v);
  const body = await encodeReply([{ status: "idle" }, form]);
  const res = await fetch(`${baseUrl}/analyses/new`, {
    method: "POST",
    headers: { cookie, "Next-Action": await actionId("createAnalysis", cookie), Accept: "text/x-component" },
    body: body as BodyInit,
    redirect: "manual",
  });
  return { status: res.status, redirect: res.headers.get("x-action-redirect"), text: await res.text() };
}

type Row = {
  id: string;
  status: string;
  created_at: string;
  error_message: string | null;
  title: string;
  interest_score: number | null;
  buying_signal_count: number | null;
};

async function rowsFor(userId: string): Promise<Row[]> {
  const { data, error } = await admin()
    .from("analyses")
    .select("id, status, created_at, error_message, title, interest_score, buying_signal_count")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw new Error("Couldn't read analyses with the secret key.");
  return (data ?? []) as Row[];
}

/** Monthly allowance per plan (mirrors src/lib/plans.ts; this script runs without the app's path aliases). */
const PLAN_LIMITS: Record<string, number> = { free: 3, starter: 30, growth: 100, business: 250 };

async function planLimitFor(userId: string): Promise<number> {
  const { data, error } = await admin().from("profiles").select("plan").eq("id", userId).maybeSingle();
  if (error) throw new Error("Couldn't read the profile with the secret key.");
  return PLAN_LIMITS[(data?.plan as string | undefined) ?? "free"] ?? 3;
}

async function deleteRows(ids: string[]) {
  if (!ids.length) return;
  const { error } = await admin().from("analyses").delete().in("id", ids);
  if (error) throw new Error("Couldn't delete test rows.");
}

/** Test user B's usage ledger is reset too, so checks can run repeatedly (ignored before migration 0003). */
async function resetUsage(userId: string) {
  const { error } = await admin().from("usage_events").delete().eq("user_id", userId);
  if (error && error.code !== "PGRST205" && error.code !== "42P01") throw new Error("Couldn't reset the test user's usage.");
}

const transcript = readFileSync(join(process.cwd(), "fixtures", "transcripts", "01-cloud-migration-strong-intent.txt"), "utf8");

async function checkSmoke() {
  // The proxy stops signed-out requests to /analyses/* (including direct
  // Server Action POSTs) before they reach the action.
  const form = new FormData();
  form.set("transcript", transcript);
  const res = await fetch(`${baseUrl}/analyses/new`, {
    method: "POST",
    headers: { "Next-Action": await actionId("createAnalysis"), Accept: "text/x-component" },
    body: (await encodeReply([{ status: "idle" }, form])) as BodyInit,
    redirect: "manual",
  });
  result(
    "signed-out direct Server Action call is redirected to sign-in",
    res.status === 307 && (res.headers.get("location") ?? "").includes("/login"),
    `http ${res.status}`
  );
}

async function checkUserA() {
  const { cookie, userId } = await sessionCookie("A");
  const rows = (await rowsFor(userId)).filter((r) => r.status === "completed");
  result("user A has at least one completed analysis", rows.length > 0, `${rows.length} completed`);
  if (!rows.length) return;
  const latest = rows[0];

  const dash = await page("/dashboard", cookie);
  result("dashboard loads signed in", dash.status === 200, `status ${dash.status}`);
  result("dashboard shows no preview badge", !dash.html.includes("Preview · sample data"));
  result("dashboard lists the latest analysis", dash.html.includes(escapeHtml(latest.title)));
  result("dashboard links to the report", dash.html.includes(`/analyses/${latest.id}`));

  // KPIs: this UTC month's completed analyses.
  const now = new Date();
  const monthStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
  const month = rows.filter((r) => new Date(r.created_at).getTime() >= monthStart);
  const allMonth = (await rowsFor(userId)).filter((r) => new Date(r.created_at).getTime() >= monthStart && r.status !== "failed");
  const signals = month.reduce((sum, r) => sum + (r.buying_signal_count ?? 0), 0);
  const scores = month.map((r) => r.interest_score).filter((n): n is number => n !== null);
  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
  const text = visibleText(dash.html);
  // Usage counts the ledger too (deleted analyses keep their credit), so it can exceed the rows that still exist.
  const limit = await planLimitFor(userId);
  // Adjacent text runs together in visibleText(), so match the exact string for each plausible count.
  const used = Array.from({ length: 51 }, (_, i) => allMonth.length + i).find((n) => text.includes(`Analyses this month${n} / ${limit}`));
  result("KPI: analyses this month", used !== undefined, `expected at least ${allMonth.length} / ${limit}${used !== undefined ? `, shown ${used} / ${limit}` : ""}`);
  result("KPI: buying signals", text.includes(`Buying signals${month.length ? signals : "—"}`), `expected ${signals}`);
  result("KPI: average interest", avg === null || text.includes(`Avg. customer interest${avg}/100`), `expected ${avg}`);

  const history = await page("/analyses", cookie);
  result("history lists the latest analysis", history.status === 200 && history.html.includes(escapeHtml(latest.title)));

  const report = await page(`/analyses/${latest.id}`, cookie);
  result("report page loads", report.status === 200, `status ${report.status}`);
  result("report shows the title", report.html.includes(escapeHtml(latest.title)));
  result("report shows quote verification", /\d+<!-- --> of <!-- -->\d+<!-- --> quotes verified|\d+ of \d+ quotes verified/.test(report.html));
  result(
    "report shows the stored interest score",
    visibleText(report.html).includes(`Customer interest${latest.interest_score}/100`),
    `expected ${latest.interest_score}/100`
  );
}

async function checkQuota() {
  const { cookie, userId } = await sessionCookie("B");
  const before = await rowsFor(userId);
  if (before.length) {
    result("user B starts with no analyses", false, `${before.length} existing rows; not touching them`);
    return;
  }
  const now = new Date().toISOString();
  const { data: inserted, error } = await admin()
    .from("analyses")
    .insert(
      [1, 2, 3].map((n) => ({
        user_id: userId,
        title: `C6 quota test ${n}`,
        transcript,
        status: "completed",
        interest_score: 50,
        buying_signal_count: 0,
        created_at: now,
        completed_at: now,
      }))
    )
    .select("id");
  const created = (inserted ?? []).map((r) => r.id as string);
  try {
    result("seeded 3 analyses for user B this month", !error && created.length === 3);

    const form = await page("/analyses/new", cookie);
    result("New analysis page shows the limit message", form.html.includes("of 3 free analyses this month"));
    result("New analysis page hides the form", !form.html.includes('name="transcript"'));

    const direct = await callCreateAnalysis(cookie, { title: "C6 4th analysis", prospectCompany: "", dealContext: "", transcript });
    result("direct Server Action call is refused with the quota error", /"code":"quota"/.test(direct.text) && !direct.redirect, `http ${direct.status}`);
    result("quota message names the limit and reset date", /used 3 of 3 free analyses this month\. Your limit resets on/.test(direct.text));

    const after = await rowsFor(userId);
    result("no 4th row was created", after.length === 3, `${after.length} rows`);

    // Credits survive deletion: record the 3 as consumed, delete them, and the limit still holds.
    const { error: ledgerError } = await admin()
      .from("usage_events")
      .insert(created.map((id) => ({ user_id: userId, analysis_id: id, created_at: now })));
    result("recorded usage events for the 3 analyses", !ledgerError, ledgerError?.code ?? "");
    await deleteRows(created);
    result("the 3 analyses were deleted", (await rowsFor(userId)).length === 0);
    const formAfterDelete = await page("/analyses/new", cookie);
    result(
      "deleting analyses doesn't restore credits (limit still shown)",
      formAfterDelete.html.includes("of 3 free analyses this month") && !formAfterDelete.html.includes('name="transcript"')
    );
    const directAfterDelete = await callCreateAnalysis(cookie, { title: "C6 after delete", prospectCompany: "", dealContext: "", transcript });
    result("direct call after deleting is still refused", /"code":"quota"/.test(directAfterDelete.text) && !directAfterDelete.redirect);
    result("no row was created after deleting", (await rowsFor(userId)).length === 0);
  } finally {
    const all = (await rowsFor(userId)).map((r) => r.id);
    await deleteRows(all);
    await resetUsage(userId);
    const left = await rowsFor(userId);
    result("user B's test analyses deleted", left.length === 0, `${left.length} left`);
  }
}

async function checkInvalidKey() {
  const { cookie, userId } = await sessionCookie("B");
  const before = await rowsFor(userId);
  if (before.length) {
    result("user B starts with no analyses", false, `${before.length} existing rows; not touching them`);
    return;
  }
  try {
    const res = await callCreateAnalysis(cookie, { title: "C5 invalid key test", prospectCompany: "", dealContext: "", transcript });
    result("action returns an error, not a redirect", !res.redirect && /"status":"error"/.test(res.text), `http ${res.status}`);
    result("error is the clean provider message", /"code":"failed"/.test(res.text) && /The AI service returned an error\./.test(res.text));
    result("error says no credit was used", /No credit was used/.test(res.text));
    result("error leaks no provider detail", !/API key|http=|request_id|sk-ant-/.test(res.text));

    const rows = await rowsFor(userId);
    const row = rows[0];
    result("one row recorded", rows.length === 1, `${rows.length} rows`);
    result("row is marked failed", row?.status === "failed", row?.status ?? "none");
    result("stored error message is sanitized", Boolean(row?.error_message) && !/API key|http=|request_id|sk-ant-/.test(row?.error_message ?? ""));

    const usage = await page("/dashboard", cookie);
    result("dashboard shows 0 of 3 used (no credit consumed)", /0<!-- -->\s*<span[^>]*>\s*\/\s*<!-- -->3|0\s*\/\s*3/.test(usage.html) || usage.html.includes("3 remaining"));
  } finally {
    await deleteRows((await rowsFor(userId)).map((r) => r.id));
    await resetUsage(userId);
    const left = await rowsFor(userId);
    result("user B's test analyses deleted", left.length === 0, `${left.length} left`);
  }
}

async function checkAnalyze() {
  const { cookie, userId } = await sessionCookie("B");
  const before = await rowsFor(userId);
  if (before.length) {
    result("user B starts with no analyses", false, `${before.length} existing rows; not touching them`);
    return;
  }
  try {
    const started = Date.now();
    const res = await callCreateAnalysis(cookie, {
      title: "Live check: real analysis",
      prospectCompany: "Kestrel Freight",
      dealContext: "",
      transcript,
    });
    const redirectSeconds = Math.round((Date.now() - started) / 1000);
    let rows = await rowsFor(userId);
    result("action redirects to the new report right away", Boolean(res.redirect?.includes(`/analyses/${rows[0]?.id}`)), `http ${res.status}, ${redirectSeconds}s`);
    const processing = await page(`/analyses/${rows[0]?.id}`, cookie);
    result("report shows progress while processing", rows[0]?.status !== "processing" || visibleText(processing.html).includes("specialist agents"));
    // The agents run in the background: wait for the row to finish (up to 5 minutes).
    while (rows[0]?.status === "processing" && Date.now() - started < 300_000) {
      await new Promise((r) => setTimeout(r, 3000));
      rows = await rowsFor(userId);
    }
    const row = rows[0];
    const seconds = Math.round((Date.now() - started) / 1000);
    result("one row recorded and completed", rows.length === 1 && row?.status === "completed", `${row?.status ?? "none"} after ${seconds}s`);
    if (row?.status === "completed") {
      const { data: events } = await admin().from("usage_events").select("analysis_id").eq("analysis_id", row.id);
      result("completion recorded one usage event", events?.length === 1, `${events?.length ?? 0} events`);
    }
    result("row has an interest score", typeof row?.interest_score === "number", String(row?.interest_score));
    if (!row || row.status !== "completed") return;

    const report = await page(`/analyses/${row.id}`, cookie);
    const text = visibleText(report.html);
    result("report page loads", report.status === 200, `status ${report.status}`);
    result("report shows the stored interest score", text.includes(`Customer interest${row.interest_score}/100`));
    const tabs = ["Overview", "Deal insights", "Qualification & risks", "Discovery", "Coaching", "Follow-up", "Ask", "Transcript"];
    const missingTabs = tabs.filter((t) => !text.replace(/&amp;/g, "&").includes(t));
    result("report has all eight tabs", missingTabs.length === 0, missingTabs.length ? `missing: ${missingTabs.join(", ")}` : "");
    result("report overview shows the brief and scores", ["Deal brief", "Deal health", "Call score", "Call outcome", "At a glance"].every((t) => text.includes(t)));
    result("report shows quote verification", /\d+ of \d+ quotes verified/.test(text));

    const dash = await page("/dashboard", cookie);
    const dashText = visibleText(dash.html);
    result("dashboard counts the analysis", dashText.includes("Analyses this month1 / 3"));
    result("dashboard lists and links the report", dash.html.includes(`/analyses/${row.id}`));
    const history = await page("/analyses", cookie);
    result("history lists the analysis", history.html.includes(`/analyses/${row.id}`));
  } finally {
    await deleteRows((await rowsFor(userId)).map((r) => r.id));
    await resetUsage(userId);
    const left = await rowsFor(userId);
    result("user B's test analyses deleted", left.length === 0, `${left.length} left`);
  }
}

/** Rendered text only: tags and React's text-separator comments removed. */
function visibleText(html: string) {
  return html
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<!-- -->/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ");
}

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
}

async function main() {
  if (!url || !publishableKey || !secretKey) throw new Error("Supabase env vars are missing from .env.local.");
  console.log(`live-check ${check} against ${baseUrl}`);
  if (check === "smoke") await checkSmoke();
  else if (check === "user-a") await checkUserA();
  else if (check === "quota") await checkQuota();
  else if (check === "invalid-key") await checkInvalidKey();
  else if (check === "analyze") await checkAnalyze();
  else throw new Error("Usage: npm run live-check -- <smoke|user-a|quota|invalid-key|analyze> [--url http://localhost:3000]");
  console.log(failures ? `\n${failures} check(s) failed.` : "\nAll checks passed.");
  process.exit(failures ? 1 : 0);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : "Unexpected error");
  process.exit(1);
});
