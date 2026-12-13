# Closely

**Turn Every Conversation Into an Opportunity.**

Closely is a SaaS platform for sales conversation intelligence. It analyzes sales call transcripts and surfaces buying signals, pain points, objections, missed revenue, competitor mentions and next steps, each backed by evidence quoted from the transcript.

## Status

| Milestone | Scope | Status |
| --- | --- | --- |
| 1 — Foundation | Next.js app, design system, landing page, auth screens, app shell & dashboard | ✅ Done |
| 1.5 — Design refinement | Geist + neutral palette with teal accent, component pass, dashboard hierarchy, validation timing | ✅ Done |
| 2 — Core | Supabase auth & data, transcript submission, AI analysis, reports | ✅ Done |
| Rebrand | CallProof → Closely, new logo and icons, design system v2 | ✅ Done |
| Revamp | Design system v3, new landing page, split auth screens, app shell with breadcrumbs, redesigned dashboard | ✅ Done |
| 3 — Monetization | Plans, credit tracking, upgrade flows, Paddle Billing in sandbox (test mode) | ✅ Done |
| 4 — Polish & deploy | Security headers, error and legal pages, Vercel deployment | In progress (`feat/deploy-polish`) |

The app runs in **preview mode** with fictional sample data, marked by a small "Preview · sample data" badge. Auth forms validate input but don't create sessions, the transcript form validates but doesn't call the AI, and paid plans are marked "Available soon".

## Stack

- Next.js 16 (App Router, Cache Components, Turbopack)
- React 19, TypeScript
- Tailwind CSS v4, shadcn/ui (Radix primitives, restyled), lucide icons, Plus Jakarta Sans for display type, Inter for UI text, Geist Mono for turn IDs and eyebrow labels
- next-themes (light / dark / system)
- Claude via the official Anthropic SDK (`@anthropic-ai/sdk`): Claude Opus 5.5 lead strategist over Claude Sonnet 5.5 sub-agents

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run lint
```

Without any environment variables the app runs in **preview mode** with sample data. To turn on real sign-in, follow [Supabase setup](#supabase-setup).

```bash
npm test           # unit tests (node:test, no extra framework)
npm run fixtures   # run the AI pipeline on fixtures/transcripts (needs ANTHROPIC_API_KEY in .env.local)
npm run check:rls  # verify Row Level Security with two test accounts (see scripts/check-rls.ts)
```

## Preview vs real mode

One switch, `isPreviewMode()` in `src/lib/preview.ts`: real mode turns on when **both** `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are set. Otherwise the app falls back to preview mode (sample data, a small "Preview · sample data" badge, forms explain that nothing is connected). Restart `npm run dev`, or rebuild, after changing these values: public env vars are inlined at build time.

## Environment variables

| Variable | Where it comes from | Exposure |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` locally; your Vercel URL in production | Public |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Dashboard → Project Settings → API | Public |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Same page: publishable key (`sb_publishable_…`) or the legacy `anon` key | Public (RLS protects data) |
| `SUPABASE_SECRET_KEY` | Same page: secret key (`sb_secret_…`) or the legacy `service_role` key | **Server only.** Used only to write analyses |
| `ANTHROPIC_API_KEY` | Anthropic Console (platform.claude.com) → API keys | **Server only** |
| `CLAUDE_LEAD_MODEL` / `CLAUDE_LEAD_EFFORT` | Optional. Lead strategist; default `claude-opus-5-5`, `medium` | Server only |
| `CLAUDE_SUBAGENT_MODEL` / `CLAUDE_SUBAGENT_EFFORT` | Optional. Sub-agents and Ask; default `claude-sonnet-5-5`, `medium` | Server only |
| `CLAUDE_MODEL_<AGENT>` / `CLAUDE_EFFORT_<AGENT>` | Optional per-agent overrides; AGENT is `SIGNALS`, `FOLLOWUP`, `COACH`, `DYNAMICS`, `DOMAIN`, `LEAD` or `ASK`. Effort: `low` to `max` | Server only |
| `CLAUDE_MAX_RETRIES` | Optional. SDK retries for 429, 5xx, timeouts and dropped connections; default 2 | Server only |
| `CLAUDE_REFUSAL_FALLBACK` | Optional: `default` (on, for models that support it) or `off` | Server only |
| `ASSEMBLYAI_API_KEY` | Optional. AssemblyAI dashboard → API keys. Turns on audio recording uploads | **Server only** |
| `ASSEMBLYAI_WEBHOOK_SECRET` | A long random string you make up; AssemblyAI sends it back to `/api/webhooks/assemblyai` | **Server only** |
| `ASSEMBLYAI_BASE_URL` | Optional. Default `https://api.eu.assemblyai.com` (EU) | Server only |
| `CRON_SECRET` | A long random string; Vercel sends it to the daily recording cleanup cron | **Server only** |
| `INTEGRATIONS_ENCRYPTION_KEY` | 32 random bytes as base64 (see `.env.example`). Encrypts customers' Retell API keys | **Server only** |
| `PADDLE_ENVIRONMENT` | `sandbox` (test mode) or `production`; must match `NEXT_PUBLIC_PADDLE_ENVIRONMENT` | Server only |
| `PADDLE_API_KEY` | Paddle > My account > Settings > Authentication > **API keys** (`pdl_sdbx_apikey_…` in sandbox) | **Server only** |
| `PADDLE_WEBHOOK_SECRET` | Paddle > Events > Notifications > your destination > **Edit destination** > secret key (`pdl_ntfset_…`) | **Server only** |
| `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` | Paddle > My account > Settings > Authentication > **Client-side tokens** (`test_…` in sandbox) | Public (by design) |
| `NEXT_PUBLIC_PADDLE_ENVIRONMENT` | `sandbox` or `production` | Public |
| `PADDLE_PRICE_STARTER` / `PADDLE_PRICE_GROWTH` / `PADDLE_PRICE_BUSINESS` | Paddle > Catalog > Products > Closely > Prices (`pri_…`) | Server only |

Billing turns on only when all eight Paddle variables are set (plus Supabase and `SUPABASE_SECRET_KEY`). If any is missing, paid plans show "Available soon", the quota message says paid plans are coming soon, and every billing action refuses. Nothing else changes.

Without `ANTHROPIC_API_KEY` or `SUPABASE_SECRET_KEY`, real mode still works for sign-in and history, and "Analyze" returns "Analysis isn't configured on this server yet. No credit was used." Without `ASSEMBLYAI_API_KEY`, the upload tab accepts transcript files only.

Put them in `.env.local` (never committed) and in Vercel → Project → Settings → Environment Variables.

## Supabase setup

1. **Create a project** at supabase.com. Using a separate project for local development keeps test users and test emails away from production.
2. **Environment:** copy `.env.example` to `.env.local` and fill in `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. **Migrations apply automatically.** Set `DATABASE_URL` in `.env.local` to the project's Postgres connection string (**Connect** button at the top of the dashboard → *Session pooler* string, with your database password filled in). `npm run dev` and `npm start` then apply any new file in `supabase/migrations/` before the server starts (`scripts/migrate.ts`); `npm run db:migrate` does it on demand.
   - Applied migrations are recorded, with a checksum, in `closely_meta.schema_migrations`, a schema the Supabase API doesn't expose. Each runs in its own transaction, and a lock stops two starts from racing. A failure rolls that migration back and stops the start, so the app never runs against a half-migrated database.
   - Migrations are written to be safe to re-run, so a database set up by hand earlier is picked up as-is.
   - Never edit an applied migration; add a new file instead (the runner warns when an applied file changed).
   - Without `DATABASE_URL` the runner skips with a warning and the server still starts. Then apply the files by hand: **SQL Editor → New query**, paste each file in order, **Run**.
   - Hosts that don't run `npm start` (Vercel runs `next build` and serves the output) need `npm run db:migrate` as a release step, with `DATABASE_URL` set there.
4. **Auth → Sign In / Providers → Email:** keep *Confirm email* on.
5. **Auth → URL Configuration:**
   - *Site URL*: `http://localhost:3000` for a development project; your production domain (e.g. `https://closely.vercel.app`) for production.
   - *Redirect URLs*: add `http://localhost:3000/**`, `https://<your-production-domain>/**`, and for Vercel preview deployments `https://*-<your-vercel-team>.vercel.app/**`. These must cover `/auth/confirm`, or Supabase falls back to the Site URL and the email link won't sign the user in.
6. **Auth → Email Templates: no changes needed.** The default templates (which use `{{ .ConfirmationURL }}`) work as-is. The app asks Supabase to send users back to `/auth/confirm?next=/dashboard` after sign-up and `/auth/confirm?next=/reset-password` after a reset request; Supabase adds a `?code=…` that `/auth/confirm` exchanges for a session (PKCE). Open the email link in the same browser you used to sign up or request the reset. Recovery sessions always land on `/reset-password`.
   
   *Optional, later:* Supabase only allows editing email templates once custom SMTP is configured. If you then want links that don't depend on the browser (the token-hash flow), set:
   - *Confirm signup*: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard`
   - *Reset password*: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password`
   
   `/auth/confirm` handles both formats. It only accepts `next` values on the app's own origin.
7. **Restart** `npm run dev`. The preview badge disappears and the auth screens talk to Supabase.

> **Email sending:** Supabase's built-in email sender is heavily rate-limited and meant for testing only. Configure custom SMTP (Auth → SMTP Settings) before launch.

## Auth architecture

- `src/proxy.ts` (Next.js 16's renamed middleware) refreshes the session cookie on every request and does optimistic redirects: signed-out users are sent from `/dashboard`, `/analyses/**`, `/settings` and `/billing` to `/login?next=…`; signed-in users are sent away from `/login` and `/signup`.
- The proxy is **not** the security boundary. Every protected Server Component, Server Action and Route Handler re-verifies the user with `supabase.auth.getClaims()` (verifies the JWT signature; `getSession()` is never trusted). See `src/lib/auth.ts`.
- Supabase clients live in `src/lib/supabase/`: `server.ts`, `client.ts`, `admin.ts` (secret key, `server-only`), `proxy.ts`.
- `next` redirect targets go through `safeRedirectPath()` (`src/lib/safe-redirect.ts`), which only allows same-origin paths. Covered by `scripts/tests/safe-redirect.test.ts`.

## Analysis pipeline

`src/lib/ai/` (all server-side; the modules that touch the API key start with `import "server-only"`):

1. **Preprocess** (`preprocess.ts`): normalize the text, split it into turns, detect `Speaker:` labels, assign stable IDs `T1…Tn`. The model sees `[T12] Customer: …`. The same function runs when a report is displayed, so turn IDs always match.
2. **Schema** (`schema.ts`): zod schemas are the source of truth: one per agent, plus the stored result. The SDK's `betaZodOutputFormat` turns each into a strict JSON Schema for Claude's structured outputs and validates the reply against it. `PROMPT_VERSION` (currently `2026-12-v3`) is stored with every analysis. Newer fields are optional in the stored schema, so older reports still render (their new sections say "not available").
3. **Agents** (`prompt.ts`, `analyze.ts`), in two phases:
   - **Phase 1:** five sub-agents read the same numbered transcript **in parallel** (default Claude Sonnet 5.5), each with a focused prompt and schema:
     - **Signals** (required): needs, pain points, buying signals, objections, competitors and the interest score (0–100, with anchored bands).
     - **Follow-up** (required): summary, each speaker's side, the **customer's questions** (answered, partly answered or unanswered), next steps, the follow-up email and data quality. Signals and follow-up were one "deal analyst" until its schema grew past the structured-output grammar limit.
     - **Coach** (optional): five skills scored 0–10 against a rubric, a coaching summary, strengths, improvements, missed opportunities and questions for the next call. The **call score** (0–100) is the mean of the five, computed in code.
     - **Dynamics** (optional): sentiment and **call outcome**, sentiment per phase, key moments, **BANT**, **deal risks** and a **stakeholder map**.
     - **Domain** (optional): picks the seller's domain (IT & cloud, cybersecurity, software development, marketing agency, consulting, other B2B) and scores discovery coverage against that domain's playbook (`src/config/domains.ts`), with what to ask next and domain talking points.
   - **Phase 2:** the **lead strategist** (default Claude Opus 5.5, medium effort) reads the transcript plus the sub-agents' verified findings and writes the **deal brief**:
     - Outlook and the reasoning behind it.
     - Top 3 priorities, with owner and timing.
     - Strategy and watch-outs.
     - CRM fields.

     It's skipped for unusable transcripts and is optional: if it fails, the report ships without it.

   If an optional agent fails, its sections show "couldn't be generated" (`result.meta.agents`). Every prompt marks the transcript and deal context as untrusted data, allows empty sections and forbids inventing anything. A prompt-injection line in the test set was flagged and ignored by every agent.
4. **Metrics and insights** (`metrics.ts`, `src/lib/insights.ts`; deterministic, unit-tested), computed from the turns:
   - Talk share by side, questions asked, longest turn and estimated duration.
   - **Interactivity** (speaker switches per minute), longest rep monologue and longest customer story.
   - Time by topic, from the sentiment phases.
   - **Deal health** (0–100): a transparent blend of interest 35%, BANT 25%, call outcome 20% and risks 20%. 70+ is healthy, 45–69 needs attention, below 45 is at risk.
   - The recommended rep talk range is 35–45%, after the Avoma and Gong benchmarks.

   Only each speaker's side comes from the model. The insights are computed when a report is shown, so older reports get the current formulas.
5. **Claude** (`claude.ts`): `client.beta.messages.parse` with adaptive thinking, `output_config.effort` and the agent's zod schema. Each agent's model and effort come from env (default Claude Sonnet 5.5 at `medium`). The SDK retries 429s, 5xx errors, timeouts and dropped connections with backoff that honors `retry-after` (`CLAUDE_MAX_RETRIES`). On supported models the server-side refusal fallback (`fallbacks: "default"`) re-runs a declined request on another model. Phase 1 must finish within 160 seconds and the whole analysis within 240 (AbortSignal deadlines). Each agent retries once on a malformed output if at least 40 seconds remain. Array length limits are applied in code.
   
   On failure the server logs one sanitized line, e.g. `[analysis <id>] failed code=rate_limited agent=deal http=429 type=rate_limit_error request_id=req_… reason="…" model=…`, never including the transcript, model output or API key.
6. **Evidence verification** (`verify.ts`, deterministic, unit-tested): every quote from every agent must be a normalized substring of the turn it cites; otherwise the transcript is searched and the turn ID corrected; otherwise the quote is dropped. "Stated" findings left without a verified quote become "Inferred" with low confidence; competitor mentions, key moments, customer questions and stakeholders without one are dropped; a "confirmed" BANT item without one becomes "partial"; sentiment phases must cite real turns, in order. Interest level is derived from the score in code. Counts are stored in `result.meta`.

**Lifecycle** (`src/app/actions/analyses.ts`): verify user → validate input → check quota → insert row (`processing`) → redirect to the report. The pipeline runs after the response (`after()`), then updates the row to `completed` or `failed` (with a sanitized message). The report page shows progress and refreshes until then; a typical analysis takes 25–40 seconds. Writes use the secret key and are always scoped to the verified user's id; RLS lets users only read and delete their own rows. Transcript text and model output are never logged.

**Usage:** free 3, starter 30, growth 100, business 250 analyses per UTC calendar month (`src/lib/plans.ts`). Failed analyses don't count. A row stuck in `processing` for more than 5.5 minutes is treated as failed (`src/lib/usage.ts`). Every completed analysis writes a row to the `usage_events` ledger (migration 0003), which outlives the analysis: **deleting an analysis doesn't restore its credit**. Usage = this month's ledger rows plus analyses that count but have no ledger row yet (in flight, or completed before the ledger existed). Until migration 0003 is applied, usage falls back to counting analyses.

**Function duration:** `/analyses/new` exports `maxDuration = 300`, and the background run lives within it. That's the Vercel Hobby maximum (see [Deployment](#deployment-vercel)).

### Uploads: recordings and transcript files

The New analysis page has two tabs: **Paste text** (as before) and **Upload** (recordings or transcript files). Each uploaded file becomes **its own analysis and uses one credit**; up to 5 files at once (`src/lib/uploads.ts`). Quota for the whole batch is checked before anything is uploaded or started, so a batch starts whole or not at all. Failed files use no credit, as always. The shared conversation name, prospect company and deal context apply to every file (with several files, the name is put before each file name).

- **Transcript files** (`.txt`, `.vtt`, `.srt`, `.docx`, up to 5 MB) are read **in the browser** and converted to `Speaker: text` lines (`src/lib/transcript-files.ts`, `src/lib/docx.ts`; no extra packages: `.docx` is unzipped with the browser's `DecompressionStream`). WebVTT voice tags (Teams), `Name: text` captions (Zoom) and `[Name]` SubRip labels become speakers; consecutive lines from one speaker are merged. Only the text is sent to the server.
- **Audio recordings** (MP3, M4A, WAV, OGG, FLAC, AAC; 30 s to 90 min; no video) need `ASSEMBLYAI_API_KEY`. Without it, the tab takes transcript files only.
  1. The browser reads the length. Files over 50 MB (the Supabase Free plan's per-file cap, also set on the bucket) are **compressed in the browser** to mono 16 kHz Opus at 24 kbps (about 11 MB per hour) with Web Audio + WebCodecs and a small Ogg muxer (`src/lib/audio/`). Browsers without WebCodecs audio encoding get a clear message.
  2. `prepareRecordingUploads` checks quota for the batch and returns a **signed upload URL** per file. The browser uploads straight to the private `recordings` bucket (`<user id>/<random id>.<ext>`), never through our functions (Vercel's request limit is 4.5 MB). The bucket has no storage policies: users can't list or read it, only the server can.
  3. `createUploadedAnalyses` verifies each path is the user's own, inserts one row per file (`processing`, `processing_stage = 'transcribing'`) and, in `after()`, gives AssemblyAI a 2-hour signed download URL (`src/lib/transcription/assemblyai.ts`, EU endpoint, speaker labels on, language detection on).
  4. When the transcript is ready, AssemblyAI calls **`/api/webhooks/assemblyai`** (header secret `ASSEMBLYAI_WEBHOOK_SECRET`; used only when `NEXT_PUBLIC_SITE_URL` is a public https URL). As a fallback, and locally, the report page calls **`/api/analyses/:id/sync`** every 5 seconds while transcribing. Either one **claims the row atomically** (sets `analysis_started_at` while it is still `transcribing` and unclaimed), so the analysis runs once (`src/lib/analysis-runner.ts`). The stage moves to `analyzing` together with the saved transcript, because migration 0007 requires a transcript past `transcribing`.
  5. A short Claude call (`speakers` agent, Sonnet at low effort) labels diarized speakers `Rep` / `Customer` (numbered if there are several; unknown ones stay `Speaker C`). The transcript is saved, cut to 60,000 characters at a line break if longer (the report then says only the first 60,000 were analyzed), the recording and AssemblyAI's transcript are **deleted**, and the normal analysis runs.
  6. Abandoned uploads (never submitted, or left by a cut-off function) are deleted after 3 hours: when the user next uploads, and by a **daily Vercel Cron** (`/api/cron/cleanup-recordings`, `vercel.json`, needs `CRON_SECRET`).
- **Timing and usage:** a recording waiting for its transcript counts as failed after 45 minutes (`TRANSCRIBING_STALE_MS`); once the agents start, the usual 5.5 minutes runs from `analysis_started_at`.
- **Migration 0007** adds the bucket, and the `source`, `source_name`, `batch_id`, `processing_stage`, `analysis_started_at`, `recording_path`, `recording_seconds`, `transcription_id` and `transcript_truncated` columns. `transcript` may be null only while a recording is transcribing (or after it failed).
- **Cost:** AssemblyAI is about $0.21 per audio hour plus $0.02 for speaker labels (Dec 2026), and new accounts get free credit. The CSP gains only `media-src 'self' blob:` (reading a picked file's length); uploads go to the Supabase origin, already in `connect-src`.

### Retell AI call import

Customers who run AI voice agents on [Retell AI](https://www.retellai.com) connect once on **/integrations**, import their calls, and choose which to analyze on **/calls**. Importing never analyzes anything.

- **Connect:** Retell has no OAuth, so the customer pastes an API key (ideally one limited to **History → Read**). `connectRetell` verifies it with a one-call `POST /v3/list-calls`, then stores it **encrypted** in `integrations.encrypted_key`: AES-256-GCM with `INTEGRATIONS_ENCRYPTION_KEY`, a random IV per value and the user id as authenticated data (`src/lib/integrations/crypto.ts`, `node:crypto`, no package). The key is never returned, logged or shown again. Migration 0008 revokes table-level `select` on `integrations` from the API roles and grants back only the metadata columns, so the ciphertext can't be read from the browser even by its owner. **Disconnect** deletes the key and asks whether to keep (default) or delete imported calls; reports already created stay.
- **Sync** (`src/lib/integrations/sync.ts`, a server action on a page with `maxDuration = 300`): pages through ended calls from the **last 90 days** with the list cursor (1,000 per page, up to 10 pages), skips calls already in `imported_calls` (unique per user, provider and Retell call id), then fetches each new call with `GET /v2/get-call/{id}` (5 at a time) for its transcript. Calls that aren't `ended` or have no transcript are skipped. At most **200 new calls per sync** within a 200-second budget; the toast says when there are more ("Sync again"). One retry on 429/5xx.
- **Transcript format** (`src/lib/integrations/retell-calls.ts`): `transcript_object` becomes `Speaker: text` lines, agent → `Rep`, user → `Customer`, transfer_target → `Transfer` (Retell agents are the seller). Consecutive turns by one speaker are merged; the plain `transcript` is the fallback.
- **Analyze** (`analyzeImportedCalls`): up to 10 calls per click, quota checked for the whole selection (`checkQuota` in `src/lib/analysis-gate.ts`, shared with New analysis), one analysis per call with `source = 'retell'` and `source_name` "Retell · agent · date", linked through `imported_calls.analysis_id` (guarded, so two clicks can't start a call twice), run with `runAndStore` in `after()`. Calls already analyzing or analyzed are skipped; failed ones run again. Calls under 200 characters show "Too short". Credits work as everywhere else: one per completed analysis, none for failures.
- **Statuses** on /calls come from the linked analysis: Not analyzed, Analyzing, Analyzed (opens the report), Failed (stale `processing` rows count as failed, as in `src/lib/usage.ts`). Deleting a report sets the call back to Not analyzed.
- **Encryption key per environment:** local and production share one database. A key saved with one `INTEGRATIONS_ENCRYPTION_KEY` can't be read with another, so a connection made locally shows "needs to be set up again" in production (disconnect and connect).
- **CSP:** unchanged; all Retell calls are server-side.
- **Logo:** `public/integrations/retell-mark.svg` and `retell-mark-white.svg` are Retell's official "mark only" files from their brand page (retellai.com/logos), used only to label the integration.

**Ask about this call** (`src/lib/ai/ask.ts`, `src/app/actions/ask.ts`): a chat on each report.
- **Model:** Claude Sonnet 5.5.
- **Input:** the numbered transcript plus the verified findings.
- **Answers:** short, with citations verified against the transcript and suggested follow-ups. It declines off-topic requests.
- **Privacy:** nothing is stored.
- **Limit:** 20 questions per user per 10 minutes, per server instance.

**API usage:** each analysis makes **6 Claude requests**: 5 Sonnet sub-agents in parallel, then 1 Opus call. Each Ask question is 1 Sonnet request. If a required sub-agent (signals or follow-up) is still rate limited after the SDK's retries, the analysis fails cleanly ("The AI service is busy right now", no credit used). Check your organization's rate limits in the Anthropic Console before real users arrive.

**Report** (`src/components/report/`): eight tabs, with the active tab in the URL hash:
- **Overview:**
  - Tiles for deal health, interest, call score and outcome.
  - The **deal brief**, with an "at a glance" list.
  - Sentiment through the call: phase blocks sized by duration, with key-moment pins.
  - Time by topic, the talk ratio against the recommended range, and next steps.
- **Deal insights:** sub-tabs for buying signals, objections, needs & pains, competitors and customer questions.
- **Qualification & risks:** deal health breakdown, BANT, stakeholders and risks.
- **Discovery:** the domain playbook, coverage, what to ask next and talking points.
- **Coaching:**
  - Skill bars and talk dynamics: talk ratio, a "who spoke when" lane chart, interactivity, monologue and story length.
  - Strengths and improvements, missed opportunities, and questions for the next call.
- **Follow-up:** next steps, copy-ready **CRM notes** and the email.
- **Ask:** the chat about this call.
- **Transcript:** searchable, with speaker sides.

Any quote opens the transcript at its turn. The charts are dependency-free. Their colors are the `--chart-*` tokens, taken from the dataviz reference palette and validated for color-vision deficiency and contrast in both themes:
- Customer: aqua.
- Rep: violet.
- Sentiment: blue for positive, red for negative.
- Single measures: blue.

Blue and violet never share a chart. Each chart has a legend or labels, hover details and a screen-reader table.

**Scripts:**
- `npm run fixtures [-- 01]`: runs the fixture transcripts through the real pipeline and prints verification, agent, score, sentiment and metric stats (no transcript text or model output).
- `npm run preview-agents -- <sample-id>`: regenerates a preview sample's agent sections (coaching, dynamics, domain, brief) into `src/lib/data/preview-agents.json`. Each run makes 6 Claude calls.
- `npm run e2e-session -- <file>`: creates (or reuses) a passwordless E2E test user and writes a one-time sign-in URL for the app's `/auth/confirm` route. `npm run e2e-session -- --cleanup` deletes that user and its analyses.
- **Test set** (`fixtures/transcripts/`): eight fictional conversations.
  - A strong-intent call and a lukewarm one.
  - A non-sales chat and a lost deal.
  - A buying committee and a transcript without speaker labels.
  - A prompt-injection attempt and an upsell with unanswered questions.

## Billing (Paddle)

Billing uses **Paddle Billing** (not Paddle Classic) as merchant of record, in the **sandbox** until you go live. Stripe isn't available in Pakistan, so there's no Stripe code. SDKs: `@paddle/paddle-node-sdk` (server) and `@paddle/paddle-js` (browser).

**The client never changes a plan.** `profiles.plan` is still the single field the quota reads, and only the webhook handler changes it, from a verified Paddle event.

### How it works

- **Checkout** (`src/components/billing/billing-checkout.tsx`, `src/app/actions/billing.ts`):
  1. On /billing, a free user clicks **Upgrade to …**.
  2. `startCheckout` verifies the user and accepts the price only if it's one of the three configured price IDs. It refuses if the user already has a live subscription.
  3. The server signs the checkout's `customData` (`user_id`, issue time and an HMAC, `src/lib/billing/link.ts`). The browser opens Paddle's overlay checkout with that price, the user's email and that `customData`. Paddle's own checkout collects the card and runs the bank's 3-D Secure check when the card needs it.
  4. On `checkout.completed` the page shows "Confirming your upgrade…" and polls the plan every 2 s for up to 60 s. It then shows success, or "This is taking longer than usual. Refresh in a minute."
- **Webhook** (`POST /api/webhooks/paddle`, `src/lib/billing/webhook.ts`):
  1. Verifies `Paddle-Signature` against the raw body with the SDK (HMAC-SHA256, 5 s tolerance). An invalid signature gets a 401 and changes nothing.
  2. Skips event IDs already in `paddle_events`. An event is recorded only after it was applied, so a database failure (500) is retried by Paddle.
  3. `subscription.*` events upsert the `subscriptions` row and map the price to a plan:
     - `active` and `trialing` set the plan.
     - `past_due` keeps the paid plan (grace while Paddle retries the payment).
     - `paused` and `canceled` set the plan to `free`.
  4. `transaction.completed` is recorded only.
  5. A known subscription is linked to its user by its Paddle id. A new one is linked only if its `custom_data` carries a valid signature from step 3, at most 30 days old, so editing `user_id` in the browser can't attach a subscription to someone else's account (`unverified_link`). Events that can't be linked or priced (`unverified_link`, `unknown_user`, `unknown_price`) return 200, so Paddle doesn't retry forever. They aren't marked as processed, so after a fix you can **Replay** them from Paddle, and the log line names the Paddle subscription.
  6. The subscription row and `profiles.plan` are written together by the Postgres function `apply_paddle_subscription` (migrations 0005 and 0006), in one transaction and one user at a time. Events older than the stored row are skipped using `occurred_at`, whichever subscription they belong to, and an old subscription ending doesn't downgrade a user who has another live one.
  7. Each event writes one sanitized log line, e.g. `[paddle] event=subscription.updated id=evt_… result=applied status=active plan=growth`. It never includes payloads, emails or card data.
  8. `src/proxy.ts` skips `/api/webhooks/` entirely, so the webhook is never redirected to /login.
- **Plan changes** (paid users), with these checks before the saved card is charged:
  - The dialog first shows Paddle's preview: the amount charged now, any credit, the next bill and the card on file, with **Use a different card** (Paddle's update-payment-method page).
  - The user confirms with their password. The server re-checks it with a temporary sign-in that it revokes right after, leaving the user's own sessions alone.
  - At most 6 attempts per user per 15 minutes, one change at a time per user, and 20 previews per 15 minutes. These limits live in memory, per server instance.
  - The current plan is read from Paddle, the change is priced again, and it's refused if the amount (in Paddle's raw currency units) differs from the one the user confirmed. That refusal doesn't count against the attempt limit.
  - `on_payment_failure: prevent_change`: if the bank declines or asks for verification, the subscription stays as it was and the user is told. If Paddle times out, the page says the result is unknown and keeps checking.
  - Upgrades use `prorated_immediately`.
  - Downgrades use `prorated_next_billing_period`: nothing is charged now and the unused time is credited on the next bill.
  - Paddle Billing can't schedule an item change for a later date (scheduled changes are only cancel, pause and resume), so a downgrade's new plan and lower allowance apply as soon as Paddle confirms it. The confirmation dialog says so.
  - The plan itself still changes via the webhook.
- **Manage billing:** `openBillingPortal` creates a Paddle customer portal session and redirects there. The portal handles the payment method, invoices and cancelling. A cancel at period end shows "Cancels on {date}" on /billing.
- **Usage period:** the quota stays per UTC calendar month for every plan ("Resets on the 1st of each month"). It is not tied to the billing period.
- **Upgrade nudge:** the sidebar's Billing item shows this month's usage ("1/3"). For free users at 80% or more, with billing configured, it becomes an "Upgrade" pill.
- **Test mode:** while `PADDLE_ENVIRONMENT=sandbox`, /billing, the plan cards, the landing pricing and the quota-reached prompt show a "Test mode" badge.

### Database: migrations 0004 to 0006

The spec called this file `0003_billing.sql`. `0003_usage_events.sql` already exists, so it's **`supabase/migrations/0004_billing.sql`**. It adds two tables:

- **`subscriptions`**, one row per user: `user_id` (pk), `paddle_customer_id`, `paddle_subscription_id` (unique), `status`, `plan`, `price_id`, `current_period_start`, `current_period_end`, `cancel_at_period_end`, `last_event_at` (for out-of-order events) and `updated_at`. RLS: users can SELECT their own row. There are no insert, update or delete policies.
- **`paddle_events`**: `event_id` (pk), `event_type`, `received_at`. RLS is on with no policies, so users have no access at all.

**`0005_billing_apply.sql`** adds the function `apply_paddle_subscription` (made stricter about event order by **`0006_billing_apply_ordering.sql`**), which the webhook uses to write the subscription row and the plan atomically. Only the server's secret key (the `service_role`) may execute it.

With `DATABASE_URL` set, `npm run dev` / `npm start` applies it automatically. Without it, apply it by hand:

1. Open your Supabase project, then **SQL Editor** → **New query**.
2. Paste the whole of `supabase/migrations/0004_billing.sql`, then click **Run**. Do the same with `0005_billing_apply.sql`, then `0006_billing_apply_ordering.sql`.
3. Check **Table Editor**: `subscriptions` and `paddle_events` exist, both with RLS enabled, and **Database → Functions** lists `apply_paddle_subscription`.

### Set up Paddle (sandbox), click by click

1. **Sandbox account:**
   1. Go to https://sandbox-vendors.paddle.com/signup.
   2. Enter your personal and business details, then click **Continue**.
   3. Confirm your email.
   4. The sandbox is a separate account from any live one, and it needs no website approval.
2. **Product and prices:**
   1. Go to **Catalog → Products → New product**.
   2. Name: `Closely`. Tax category: the **SaaS** option (`saas`; `standard` and `saas` are available on every account). Click **Save**.
   3. Open the product. Under **Prices**, click **New price**: base price **19.00 USD**, type **Recurring**, billing period **Monthly** (every 1 month), no trial, name `Starter`. Click **Save**.
   4. Repeat for **49.00** `Growth` and **99.00** `Business`.
   5. On each price, set the **maximum quantity to 1**. Closely sells one plan per account; with a higher maximum, Paddle's checkout shows a quantity stepper and someone could pay for two plans and get one.
   6. Copy each price ID (`pri_…`) into `PADDLE_PRICE_STARTER`, `PADDLE_PRICE_GROWTH` and `PADDLE_PRICE_BUSINESS`.
3. **API key:**
   1. Go to **My account → Settings → Authentication → API keys → New API key** (direct link: https://sandbox-vendors.paddle.com/settings/authentication).
   2. Name: `Closely local`. Permissions: **Subscriptions: write** (`subscription.write`, includes read) and **Customer portal sessions: write** (`customer_portal_session.write`).
   3. Keep the default expiry, or set up to one year. Click **Save**.
   4. Copy the key into `PADDLE_API_KEY`. Paddle shows it only once.
4. **Client-side token:**
   1. On the same page, go to **Client-side tokens → New client-side token**.
   2. Name: `Closely web`. Click **Save**.
   3. Use the **⋯** button next to the token, choose **Copy**, and paste it into `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` (`test_…`).
5. **Default payment link** (required before Paddle will create any checkout):
   1. Go to **Checkout → Checkout configuration** and find the **Default payment link** heading.
   2. Enter `http://localhost:3000/billing` and click **Save**. Overlay checkout opens on any domain in sandbox, including localhost, with no domain approval.
   3. If the field rejects `localhost` (Paddle's docs recommend your own domain), enter your tunnel URL instead, e.g. `https://<random>.trycloudflare.com/billing` (see the next section).
6. **Checkout look:**
   1. Go to **Checkout → Checkout configuration → Styling**.
   2. Set the brand colour to **`#0F766E`** (Closely's primary teal; overlay checkout uses it for the button and highlights). Optionally set the font to the system font, which is closer to the app's Inter than the default Lato. Click **Save**.
   3. The app already opens the overlay as a one-page checkout, matched to light or dark mode, without the discount field (`src/components/billing/billing-checkout.tsx`). The layout and order summary of the overlay belong to Paddle; full control would need Paddle's inline checkout.
7. **Notification destination (webhook):**
   1. Start the tunnel (next section) and copy its URL.
   2. Go to **Events → Notifications → New destination**.
   3. Description: `Closely local`. Type: **Webhook (URL)**. URL: `https://<random>.trycloudflare.com/api/webhooks/paddle`. API version: the latest.
   4. Usage type: **Platform and simulation**, so the simulator works too.
   5. Events: `subscription.created`, `subscription.activated`, `subscription.updated`, `subscription.canceled`, `subscription.paused` and `transaction.completed`. `subscription.resumed`, `subscription.past_due` and `subscription.trialing` are optional; they're handled the same way.
   6. Click **Save destination**.
   7. Open the destination's **⋯** menu, choose **Edit destination**, and copy the **secret key** (`pdl_ntfset_…`) into `PADDLE_WEBHOOK_SECRET`.
8. **Environment:**
   1. Set `PADDLE_ENVIRONMENT=sandbox` and `NEXT_PUBLIC_PADDLE_ENVIRONMENT=sandbox` in `.env.local`.
   2. Restart `npm run dev`. Public variables are read at start.
9. **Test cards** (sandbox only; any future expiry date, any name, CVC `100`):
   - `4242 4242 4242 4242`: succeeds, no 3-D Secure.
   - `4000 0566 5566 5556`: succeeds (Visa debit).
   - `4000 0038 0000 0446`: succeeds after the 3-D Secure challenge.
   - `4000 0000 0000 0002`: declined.
   - `4000 0027 6000 3184`: succeeds first, declines on renewal (tests `past_due`).

### Local webhook testing (tunnel)

Paddle must reach the webhook from the internet. A Cloudflare quick tunnel needs no account and adds no project dependency. In a second PowerShell window, with `npm run dev` running:

```powershell
npx --yes cloudflared tunnel --url http://localhost:3000
```

(Or install it once with `winget install --id Cloudflare.cloudflared`, then run `cloudflared tunnel --url http://localhost:3000`.)

It prints a URL like `https://random-words.trycloudflare.com`. Paste **`https://random-words.trycloudflare.com/api/webhooks/paddle`** into the notification destination. A quick tunnel gets a new URL every time it starts, so update the destination (**Edit destination → URL**) after each restart. If you have ngrok, `ngrok http 3000` works the same way.

To check the route is reachable, run this in PowerShell. A 401 means the route works: the forged request is rejected.

```powershell
Invoke-WebRequest -Method Post -Uri "https://random-words.trycloudflare.com/api/webhooks/paddle" -Body '{}' -ContentType 'application/json' -SkipHttpErrorCheck | Select-Object StatusCode
```

(`-SkipHttpErrorCheck` needs PowerShell 7. In Windows PowerShell 5.1, drop it and read the 401 from the error.)

The destination URL must end in **`/api/webhooks/paddle`**. A POST that carries a `Paddle-Signature` header but goes to any other path (for example the bare tunnel URL) gets a 404, so a wrong URL shows as failed in Paddle's log instead of "Delivered".

Webhook logs appear in the `npm run dev` window, one line per event. Paddle also shows each delivery under **Events → Notifications → (destination) → Logs**. Paddle rejects signatures more than 5 seconds old, so if every event fails with 401, sync your clock: Settings → Time & language → Date & time → **Sync now**.

### Live sandbox test

1. **Upgrade to Starter:**
   1. Signed in as a free user, open /billing and click **Upgrade to Starter**.
   2. Pay with `4242 4242 4242 4242`.
   3. The page shows "Confirming your upgrade…", then "You're on Starter".
   4. The usage tile shows "0 / 30" (or your count this month), and the log shows `subscription.created … result=applied plan=starter`.
2. **Upgrade to Growth:**
   1. Click **Upgrade to Growth** and confirm.
   2. Paddle charges the prorated difference, and the plan becomes Growth after the `subscription.updated` webhook.
3. **Cancel:**
   1. Click **Manage billing**, then cancel in the portal.
   2. /billing shows "Cancels on {date}" (`cancel_at_period_end`), and the plan stays Growth until then.
   3. To end it now, cancel the subscription in the dashboard:
      1. Go to **Customers**, open the customer, and click the subscription under **Subscriptions**.
      2. Choose **Cancel subscription**, pick the option that cancels immediately (not at the next billing period), and confirm.
      3. Paddle sends a real `subscription.canceled` and the plan becomes Free.
      4. Paddle refuses cancellations within 30 minutes of the next billing date.
   4. Or use **Events → Simulations → New simulation** with your destination and the scenario **Subscription cancellation** (or single event `subscription.canceled`). Click **View → Payload** and set `data.id` to the real subscription ID (`sub_…`, shown in the dashboard), then **Replay**. The handler links it through the stored subscription even if the sample payload's `custom_data` or price is different.
4. **Forged webhook:** send the `Invoke-WebRequest` above, or any body with a wrong `Paddle-Signature`. It gets a 401 and nothing changes.
5. **Disallowed price:** `startCheckout` and `changePlan` reject any price ID other than the three configured ones ("That plan isn't available"). This is covered by `scripts/tests/billing.test.ts`.

### Before taking real payments

- Complete Paddle's **account verification** for the live account (vendors.paddle.com): business details, identity and payout details.
- **Website approval:** the live domain must be approved under **My account → Settings → Website approval**, and every subdomain needs its own approval.
- Paddle requires these to be published on that domain: **terms of service**, a **privacy policy** and a **refund policy**, plus clear pricing and the product description. Closely doesn't have these pages yet.
- Set the live **default payment link** to the production /billing URL.
- Create live products and prices, a live API key (`pdl_live_apikey_…`), a client-side token (`live_…`) and a notification destination pointing at the production URL. Then set both environment variables to `production`. The "Test mode" badge disappears.
- Optionally allowlist Paddle's webhook IPs in front of the app.
- Make sure your host or reverse proxy sets `X-Forwarded-Host` itself (Vercel does). Next's Server Action origin check trusts it.
- With several server instances, move the plan-change rate limit and lock from memory to the database.
- In Supabase, leave "single session per user" off. The password re-check signs in briefly, and with that setting on it would end the user's real session.

## Deployment (Vercel)

Closely deploys to Vercel's free Hobby plan as a Next.js project. **Every push to `main` deploys to production automatically**; pushes to other branches get preview deployments.

### Settings

- **Framework:** Next.js. Vercel detects it; keep the default build command (`next build`) and output.
- **Region:** `vercel.json` pins functions to **Tokyo (`hnd1`)**, next to the Supabase database (`ap-northeast-1`).
- **Function duration:** the analysis runs in `after()` within `/analyses/new`'s `maxDuration = 300`. That's the Hobby maximum with Fluid compute, which is on by default, and `after()` work shares it. The analysis itself has a 240 s budget: sub-agents get up to 160 s, the lead strategist the rest. A typical analysis takes 25–40 s. A row the platform cuts off counts as failed after 5.5 minutes (`PROCESSING_STALE_MS`), so its credit is freed.
- **Cron:** `vercel.json` runs `/api/cron/cleanup-recordings` once a day (03:00 UTC), the Hobby maximum.
- **Migrations:** Vercel runs only `next build`, not `npm start`, so migrations don't apply there. **Apply 0007 before deploying the upload feature**: the app reads its new columns. Likewise **apply 0008 before deploying the Retell import** (new tables, and `retell` added to `analyses.source`). The same Supabase project serves local and production, and `npm run dev` already applies new files. For a separate production database, run `npm run db:migrate` with its `DATABASE_URL` before deploying, or paste the files into the SQL editor.

### Environment variables

In Vercel → Project → **Settings → Environment Variables**, add each one below for **Production**. Tick **Preview** too if you'll use preview deployments, since they share the same sandbox. Changes apply to the next deployment, so redeploy after editing.

| Variable | Production | Preview | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | ✓ | — | `https://<project>.vercel.app` (no trailing slash). Used in auth email links. |
| `NEXT_PUBLIC_SUPABASE_URL` | ✓ | ✓ | Public. Also allowed in the CSP's `connect-src`, so it must be set at build time. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | ✓ | ✓ | Public. |
| `SUPABASE_SECRET_KEY` | ✓ | ✓ | Server only. |
| `ANTHROPIC_API_KEY` | ✓ | ✓ | Server only. |
| `PADDLE_ENVIRONMENT` | ✓ | ✓ | `sandbox` |
| `NEXT_PUBLIC_PADDLE_ENVIRONMENT` | ✓ | ✓ | `sandbox` |
| `PADDLE_API_KEY` | ✓ | ✓ | Server only. |
| `PADDLE_WEBHOOK_SECRET` | ✓ | ✓ | Server only, from the Vercel destination (see below). |
| `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` | ✓ | ✓ | Public. |
| `PADDLE_PRICE_STARTER` / `_GROWTH` / `_BUSINESS` | ✓ | ✓ | |
| `CLAUDE_*` | optional | optional | Only to override models or effort. |
| `ASSEMBLYAI_API_KEY` | ✓ | ✓ | Server only. Turns on recording uploads. |
| `ASSEMBLYAI_WEBHOOK_SECRET` | ✓ | ✓ | Server only. Any long random string. |
| `CRON_SECRET` | ✓ | — | Server only. For the daily recording cleanup cron. |
| `INTEGRATIONS_ENCRYPTION_KEY` | ✓ | ✓ | Server only. Encrypts Retell API keys. |

Don't add `DATABASE_URL` to Vercel. It's only for the migration runner on your machine. Never prefix a server-only key with `NEXT_PUBLIC_`.

### Supabase URL settings

Go to **Authentication → URL Configuration**:

- **Site URL:** `https://<project>.vercel.app`
- **Redirect URLs:** keep `http://localhost:3000/**`, then add `https://<project>.vercel.app/**`. For preview deployments, also add `https://*-<your-vercel-account-slug>.vercel.app/**`.

### Paddle sandbox settings

- **Checkout → Checkout configuration → Default payment link:** `https://<project>.vercel.app/billing`. The sandbox needs no website approval.
- **Events → Notifications:** add a destination with URL `https://<project>.vercel.app/api/webhooks/paddle` and the same events as the local one. Put its secret key in Vercel as `PADDLE_WEBHOOK_SECRET`. Keep the tunnel destination for local testing if you like: each destination has its own secret, and `.env.local` keeps the local one.

### Redeploy

Push to `main` and Vercel builds and deploys. To redeploy without a change (e.g. after editing env vars), go to **Deployments → ⋯ → Redeploy**.

### Email

Auth emails (confirmation, password reset) use Supabase's built-in sender. It's rate-limited and fine for a demo. Configure custom SMTP before real users arrive (**Authentication → Emails → SMTP Settings**).

### Before real launch

- **Custom domain:** add it in Vercel → Settings → Domains, then update `NEXT_PUBLIC_SITE_URL`, the Supabase Site URL and redirect URLs, and Paddle's default payment link and webhook URL.
- **Custom SMTP** for auth emails, with your own sending domain.
- **Paddle live:** complete account verification and website approval, create live products and prices, keys and a notification destination, then switch both Paddle environments to `production`. See [Before taking real payments](#before-taking-real-payments).
- **Legal review:** /terms, /privacy and /refund are drafts marked "not legal advice". They need a real review, a contact address, the legal entity and a decided refund window.
- **Final product name** and brand check.
- **Shared rate limits:** move the plan-change rate limit and lock to the database if you run more than one instance.

## Project structure

```
src/
  app/
    (marketing)/          Landing page (/)
    (auth)/               /login, /signup, /forgot-password, /reset-password, /auth/confirm, /auth/error
    actions/              Server Actions (auth, analyses, billing, integrations)
    api/webhooks/paddle/  Paddle webhook (POST /api/webhooks/paddle)
    api/webhooks/assemblyai/  Transcript-ready webhook (POST /api/webhooks/assemblyai)
    api/analyses/[id]/sync/   Transcription status check from the report page
    api/cron/cleanup-recordings/  Daily deletion of abandoned recording uploads
    (app)/                Authenticated app shell
      dashboard/          /dashboard
      analyses/           /analyses, /analyses/new, /analyses/[id] (report)
      calls/              /calls (imported Retell calls)
      integrations/       /integrations (connect Retell AI)
      billing/            /billing
      settings/           /settings
    globals.css           Design tokens (colour, type scale, radius, elevation)
    not-found.tsx
  components/
    ui/                   shadcn/ui primitives, restyled to the design tokens
    report/               Evidence-backed finding components
    brand/                Logo (LogoMark + wordmark lockup)
    marketing/            Landing page sections
    auth/                 Auth forms and fields
    app/                  App shell, dashboard widgets, transcript form
    billing/              Paddle.js checkout, plan-change dialog, Manage billing, Test mode badge
    shared/               Used across marketing and app (plan cards, finding labels, synthetic badge)
  config/                 Site config, plans, finding categories, app nav
  hooks/                  Form validation timing hook
  lib/                    Data seam (lib/data), auth, Supabase clients, preview switch, samples, validation, billing (lib/billing)
  proxy.ts                Session refresh + optimistic route protection
supabase/migrations/      SQL migrations (applied on dev/start by scripts/migrate.ts)
fixtures/transcripts/     Fictional test transcripts for `npm run fixtures`
scripts/                  node:test unit tests, fixtures runner, RLS check
```

## Brand

- **Name:** Closely. **Tagline:** "Turn Every Conversation Into an Opportunity." Both live in `src/config/site.ts`.
- **Mark:** three shapes in a 24×30 viewBox. The geometry is final; don't redraw or round it. `src/components/brand/logo.tsx` inlines it with `fill="currentColor"`, so it follows the foreground colour (it's never teal).
- **Lockup:** `<Logo size="sm|md|lg" />` (text 16/18/19px, mark 18/21/22px, gap 8/9/10px; mark ≈ 1.15× the text, gap ≈ 0.5×). The wordmark is Plus Jakarta Sans 700 at −0.03em. `markOnly` renders the mark alone. Use `lg` in the landing header, `md` on auth and 404, and `sm` in the sidebar, mobile bar and footer.
- **Landing photo:** `public/images/landing-video-call.jpg`, from Unsplash (photo `HJgaV1qjHS0`), free under the Unsplash License. Attribution isn't required. It appears in the Coaching tab of the product tour; every other landing visual is built from the real report components and the fictional sample reports (`src/components/marketing/mock.tsx`, `hero-visual.tsx`, `product-tour.tsx`).
- **Brand gradients:** `public/images/brand-mesh-light.jpg` and `brand-mesh-dark.jpg` were generated for this project from the brand palette (teal, sky, indigo) with light grain, so no license applies. They back the hero stage, the final call to action and the dashboard welcome banner; the dark one is used in dark mode.
- **Auth artwork:** `public/images/auth-abstract.jpg`, an abstract teal 3D render from Unsplash (`photo-1618172193622-ae2d025f4032` on the Unsplash image CDN), free under the Unsplash License. Used full-bleed in the sign-in and sign-up side panel; it is decorative, so its alt text is empty.
- **Source files:** `brand-assets/` (SVG with metadata stripped; PNG/ICO re-saved as pixels only). Served copies: `src/app/icon.svg` (switches colour with `prefers-color-scheme`), `src/app/favicon.ico`, `src/app/apple-icon.png`, `public/icon-512.png`. The manifest is `src/app/manifest.ts` (theme `#F7F8FA`).

## Design system (v3)

All colours, type sizes, radii and shadows live in `src/app/globals.css`. Components use tokens only: no hex values, Tailwind palette classes, default text sizes or direct font weights. Every custom text, radius and shadow class must also be listed in `src/lib/utils.ts` (see `cn()` below).

- **Fonts:** Plus Jakarta Sans (`--font-display`, weights 500–800) sets display type, titles, metrics and the wordmark. Inter (variable, optical sizing) sets everything else. Geist Mono sets transcript turn IDs (`text-mono-meta`) and eyebrow labels (`text-eyebrow`, uppercase).
- **Type scale:** each class sets size, line height, weight and tracking.

  | Class | Size | Font / weight | Notes |
  | --- | --- | --- | --- |
  | `text-display` | 64/68 (56/60 tablet, 40/44 mobile) | Jakarta 700 | Landing hero |
  | `text-headline` | 40/46 (30/36 mobile) | Jakarta 700 | Landing sections, 404 |
  | `text-title` | 24/30 | Jakarta 700 | Page titles |
  | `text-title-sm` | 20/28 | Jakarta 700 | |
  | `text-card-title` | 17/24 | Jakarta 650 | Card and plan titles |
  | `text-metric` / `-sm` / `-xl` | 30/36 · 22/28 · 40/40 | Jakarta 700 | Tabular numbers |
  | `text-lead` | 19/30 (17/28 mobile) | Inter 400 | Landing subheads |
  | `text-eyebrow` | 12/16 | Mono 500 | Uppercase section labels |
  | `text-heading` | 15/22 | Inter 600 | Section and card headers |
  | `text-subheading` | 14/20 | Inter 600 | Finding and list titles |
  | `text-body` / `text-prose` | 14/22 · 15/26 | Inter 400 | |
  | `text-label` / `text-meta` | 13/18 | Inter 500 / 400 | |
  | `text-caption` | 12/16 | Inter 500 | |
  | `text-button` / `text-button-lg` | 13/20 · 15/20 | Inter 550 | |
- **Colour (light / dark):**
  - Neutrals are cool slate: background `#F7F8FA` / `#0A0D13`, card white / `#11151C`, foreground `#111827`, border `#E4E7EC`, `border-strong` `#D0D5DD`.
  - Primary buttons are deep teal `#0F766E` with white text (5.5:1); in dark mode `#2DD4BF` with dark text. `brand` (`#0D9488`) marks focus rings, active nav, tab underlines and bars; `brand-text` is for links.
  - Decorative partner hues `indigo`, `violet` and `sky` (each with `-subtle`) tint icon tiles, monograms and hero glows only.
  - `ink` (`#0B1120`) with `ink-raised`, `ink-border`, `ink-foreground` and `ink-muted` is the inverse surface for the landing proof band, the final CTA and the auth panel.
  - `success`, `warning` and `destructive` (each with `-subtle`) mark status: badges, dots, pills and thin bars.
- **Shape and depth:** radii are badges 6px, controls 8px, cards 12px, dialogs 16px, panels 20px (`rounded-panel`, for landing stages, app windows and the dashboard banner). Shadows: `shadow-xs` (secondary buttons), `shadow-card` (every card), `shadow-card-hover`, `shadow-float` (menus, floating product cards), `shadow-popover`, `shadow-dialog`, `shadow-button`.
- **Backgrounds:** `bg-grid`, `bg-grid-ink` and `bg-dots` patterns, faded with `mask-fade-radial` or `mask-fade-b`, plus blurred brand/indigo glows. `text-gradient-brand` is used once, on the hero headline.
- **Layout:**
  - Landing content is max 1240px with 32px side padding; sections are 96–128px apart.
  - The app sidebar is 256px (white, grouped Workspace / Account navigation with this month's usage on Billing, "Next up", the daily tip, account menu). It fits without scrolling: on desktop windows 800px tall or less the tip drops its description, and at 760px or less it hides. The top bar is 64px on desktop (breadcrumbs, preview badge, theme toggle, New analysis) and 56px on mobile.
  - Page padding is 40px desktop / 20px mobile, content max 1200px. Card padding is 20–24px.
  - The report's tab bar sticks under the top bar.
- **Motion:** 150–200ms colour, shadow and transform transitions; floating hero cards drift slowly (`animate-float`). `prefers-reduced-motion` turns all of it off.
- **Validation timing:** no errors before the first submit. After a failed submit, fields re-validate on change and on blur (`src/hooks/use-form-validation.ts`).
- **`cn()`:** always import from `@/lib/utils`. It's configured to know the custom type scale, radii and shadows; the bare `cn` package would drop `text-caption` when merged with a colour class. shadcn's CLI writes `import { cn } from "cn"` into new components, so change that import after `shadcn add`.
- **Report components** (`src/components/report/`):
  - `EvidenceQuote`: muted block with a 2px brand rule, speaker and mono turn ID.
  - `FindingBasis`: Stated (solid dot) vs Inferred (hollow dot, muted).
  - `InterestScore` / `InterestMetric` / `InterestBar`: 0–100. Levels are Low 0–39, Medium 40–69 and High 70–100, with bands in `src/lib/interest.ts`.
  - `FindingCard`: a finding laid out as text, not a card. Sections are listed in `report/sections.ts`.
- **Preview mode:** one switch, `isPreviewMode()` in `src/lib/preview.ts`. Pages read data through `src/lib/data/` and don't know which mode is active. Add `?empty=1` to `/dashboard` or `/analyses` to see the zero-data state.
