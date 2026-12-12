# Closely

**Turn Every Conversation Into an Opportunity.**

Closely is a SaaS platform for sales conversation intelligence. It analyzes sales call transcripts and surfaces buying signals, pain points, objections, missed revenue, competitor mentions and next steps, each backed by evidence quoted from the transcript.

## Status

| Milestone | Scope | Status |
| --- | --- | --- |
| 1 — Foundation | Next.js app, design system, landing page, auth screens, app shell & dashboard | ✅ Done |
| 1.5 — Design refinement | Geist + neutral palette with teal accent, component pass, dashboard hierarchy, validation timing | ✅ Done |
| 2 — Core | Supabase auth & data, transcript submission, AI analysis, reports | ✅ Done |
| Rebrand | CallProof → Closely, new logo and icons, design system v2 | On `design/closely-v2` |
| 3 — Monetization | Plans, credit tracking, upgrade flows, Stripe test mode | Not started |
| 4 — Polish & deploy | Journey testing, fixes, Vercel deployment | Not started |

The app runs in **preview mode** with fictional sample data, marked by a small "Preview · sample data" badge. Auth forms validate input but don't create sessions, the transcript form validates but doesn't call the AI, and paid plans are marked "Available soon".

## Stack

- Next.js 16 (App Router, Cache Components, Turbopack)
- React 19, TypeScript
- Tailwind CSS v4, shadcn/ui (Radix primitives, restyled), lucide icons, Inter (with Geist Mono for turn IDs)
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

Without `ANTHROPIC_API_KEY` or `SUPABASE_SECRET_KEY`, real mode still works for sign-in and history, and "Analyze" returns "Analysis isn't configured on this server yet. No credit was used."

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

**Usage:** free 3, starter 30, growth 100, business 250 analyses per UTC calendar month (`src/lib/plans.ts`). Failed analyses don't count. A row stuck in `processing` for more than 6 minutes is treated as failed (`src/lib/usage.ts`). Every completed analysis writes a row to the `usage_events` ledger (migration 0003), which outlives the analysis: **deleting an analysis doesn't restore its credit**. Usage = this month's ledger rows plus analyses that count but have no ledger row yet (in flight, or completed before the ledger existed). Until migration 0003 is applied, usage falls back to counting analyses.

**Function duration:** `/analyses/new` exports `maxDuration = 300` (the background run lives within it). Check that your hosting plan allows 300-second functions.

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

## Project structure

```
src/
  app/
    (marketing)/          Landing page (/)
    (auth)/               /login, /signup, /forgot-password, /reset-password, /auth/confirm, /auth/error
    actions/              Server Actions (auth, analyses)
    (app)/                Authenticated app shell
      dashboard/          /dashboard
      analyses/           /analyses, /analyses/new, /analyses/[id] (report)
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
    shared/               Used across marketing and app (plan cards, finding labels, synthetic badge)
  config/                 Site config, plans, finding categories, app nav
  hooks/                  Form validation timing hook
  lib/                    Data seam (lib/data), auth, Supabase clients, preview switch, samples, validation
  proxy.ts                Session refresh + optimistic route protection
supabase/migrations/      SQL migrations (applied on dev/start by scripts/migrate.ts)
fixtures/transcripts/     Fictional test transcripts for `npm run fixtures`
scripts/                  node:test unit tests, fixtures runner, RLS check
```

## Brand

- **Name:** Closely. **Tagline:** "Turn Every Conversation Into an Opportunity." Both live in `src/config/site.ts`.
- **Mark:** three shapes in a 24×30 viewBox. The geometry is final; don't redraw or round it. `src/components/brand/logo.tsx` inlines it with `fill="currentColor"`, so it follows the foreground colour (it's never teal).
- **Lockup:** `<Logo size="sm|md|lg" />` (text 16/18/19px, mark 18/21/22px, gap 8/9/10px; mark ≈ 1.15× the text, gap ≈ 0.5×). The wordmark is Inter 650 at −0.03em. `markOnly` renders the mark alone. Use `lg` in the landing header, `md` on auth and 404, and `sm` in the sidebar, mobile bar and footer.
- **Landing photo:** `public/images/landing-video-call.jpg`, from Unsplash (photo `HJgaV1qjHS0`), free under the Unsplash License. Attribution isn't required.
- **Source files:** `brand-assets/` (SVG with metadata stripped; PNG/ICO re-saved as pixels only). Served copies: `src/app/icon.svg` (switches colour with `prefers-color-scheme`), `src/app/favicon.ico`, `src/app/apple-icon.png`, `public/icon-512.png`. The manifest is `src/app/manifest.ts` (theme `#FAFAF9`).

## Design system (v2)

All colours, type sizes, radii and shadows live in `src/app/globals.css`. Components use tokens only: no hex values, Tailwind palette classes, default text sizes or direct font weights.

- **Font:** Inter via `next/font/google`, variable with the optical-size axis, so UI text uses the text cut and headlines get the tighter display cut automatically. Letter-spacing follows Inter's size-based recommendation (from −0.028em on the display size to 0 on captions). Weights 400/500/600 (650 for the wordmark). Geist Mono (`text-mono-meta`, 12px) is used only for transcript turn IDs.
- **Type scale:** each class sets size, line height, weight and tracking.

  | Class | Size | Weight | Notes |
  | --- | --- | --- | --- |
  | `text-display` | 52/56 (36/40 mobile) | 600 | −0.04em, landing hero |
  | `text-headline` | 32/38 (26/32 mobile) | 600 | −0.03em, landing sections, 404 |
  | `text-title` | 22/28 | 600 | Page titles |
  | `text-title-sm` | 20/28 | 600 | Auth card titles |
  | `text-heading` | 15/22 | 500 | Section titles |
  | `text-subheading` | 14/20 | 500 | Card and finding titles |
  | `text-body` | 14/22 | 400 | |
  | `text-prose` | 15/26 | 400 | Report prose, with `.prose-measure` (66ch) |
  | `text-label` | 13/18 | 500 | |
  | `text-meta` | 13/18 | 400 | |
  | `text-caption` | 12/16 | 500 | +0.01em, never uppercase |
  | `text-metric` | 28/32 | 500 | −0.03em, tabular |
  | `text-button` / `text-button-lg` | 13/20 / 14/20 | 500 | |
- **Colour (light / dark):**
  - Neutrals: background `#FAFAF9` / `#0B0B0B`; card `#FFFFFF` / `#111111`; foreground `#191919` / `#EDEDED`; border `#EAEAEA` / `#222222`.
  - Primary buttons are foreground-coloured (`#191919` with white text; `#EDEDED` with `#111111` text in dark mode).
  - Teal `brand` (`#0D9488` / `#14B8A6`) is for non-text marks only: focus ring, active-nav bar, evidence rule, score and usage bars. Text links use `brand-text` (`#0F766E` / `#2DD4BF`). Aim for at most about three teal elements per screen.
  - `success`, `warning` and `destructive` (each with `-subtle`) appear only on small badges, 6px dots (`<Dot />`, `<DotLabel />`) and thin bars. There are no coloured card backgrounds and no gradients or glows.
- **Contrast (AA), deliberate deviations from the spec values:**
  - `muted-foreground` is `#707070`, not `#737373`, so it passes on `muted` surfaces.
  - `tertiary-foreground` (`#A3A3A3` / `#6B6B6B`) is for disabled text only. Placeholders use `muted-foreground`.
  - Small destructive text on `destructive-subtle` uses `destructive-text` (`#B91C1C`).
- **Shape and depth:** radii are badges 4px, buttons/inputs 6px, cards 8px, dialogs 10px (`rounded-badge`, `rounded-control`, `rounded-card`, `rounded-dialog`). Cards have no shadow; popovers use `shadow-popover` and dialogs `shadow-dialog`. Avoid box-in-box: inside a card, separate content with spacing and dividers.
- **Spacing and sizing:**
  - Page padding is 40px desktop / 20px mobile, with content max 1120px.
  - Spacing is 40px between sections, 16px between related blocks and between form fields; card padding is 20px.
  - Buttons are 30/34/40px tall and inputs 36px (40px on auth screens).
  - The sidebar is 232px with 32px rows; the mobile top bar is 52px.
- **Motion:** 120–150ms, colour and opacity only. `prefers-reduced-motion` is respected.
- **Validation timing:** no errors before the first submit. After a failed submit, fields re-validate on change and on blur (`src/hooks/use-form-validation.ts`).
- **`cn()`:** always import from `@/lib/utils`. It's configured to know the custom type scale, radii and shadows; the bare `cn` package would drop `text-caption` when merged with a colour class. shadcn's CLI writes `import { cn } from "cn"` into new components, so change that import after `shadcn add`.
- **Report components** (`src/components/report/`):
  - `EvidenceQuote`: muted block with a 2px brand rule, speaker and mono turn ID.
  - `FindingBasis`: Stated (solid dot) vs Inferred (hollow dot, muted).
  - `InterestScore` / `InterestMetric` / `InterestBar`: 0–100. Levels are Low 0–39, Medium 40–69 and High 70–100, with bands in `src/lib/interest.ts`.
  - `FindingCard`: a finding laid out as text, not a card. Sections are listed in `report/sections.ts`.
- **Preview mode:** one switch, `isPreviewMode()` in `src/lib/preview.ts`. Pages read data through `src/lib/data/` and don't know which mode is active. Add `?empty=1` to `/dashboard` or `/analyses` to see the zero-data state.
