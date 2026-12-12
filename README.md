# CallProof

**Turn Every Conversation Into a Business Opportunity.**

CallProof is a SaaS platform for sales conversation intelligence. It analyzes sales call transcripts and surfaces buying signals, pain points, objections, missed revenue, competitor mentions and next steps, each backed by evidence quoted from the transcript.

## Status

| Milestone | Scope | Status |
| --- | --- | --- |
| 1 — Foundation | Next.js app, design system, landing page, auth screens, app shell & dashboard | ✅ Done |
| 1.5 — Design refinement | Geist + neutral palette with teal accent, component pass, dashboard hierarchy, validation timing | ✅ Done |
| 2 — Core | Supabase auth & data, transcript submission, Gemini analysis, reports | Built — Phase C live checks pending (see below) |
| 3 — Monetization | Plans, credit tracking, upgrade flows, Stripe test mode | Not started |
| 4 — Polish & deploy | Journey testing, fixes, Vercel deployment | Not started |

The app runs in **preview mode** with fictional sample data, marked by a small "Preview · sample data" badge. Auth forms validate input but don't create sessions, the transcript form validates but doesn't call the AI, and paid plans are marked "Available soon".

## Stack

- Next.js 16 (App Router, Cache Components, Turbopack)
- React 19, TypeScript
- Tailwind CSS v4, shadcn/ui (Radix primitives, restyled), lucide icons, Geist
- next-themes (light / dark / system)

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
npm run fixtures   # run the AI pipeline on fixtures/transcripts (needs GEMINI_* in .env.local)
npm run check:rls  # verify Row Level Security with two test accounts (see scripts/check-rls.ts)
npm run diagnose:gemini  # check the Gemini key/model: minimal calls, models list (never prints the key)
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
| `GEMINI_API_KEY` | Google AI Studio → API keys | **Server only** |
| `GEMINI_MODEL` | A current Gemini model ID you choose (e.g. a Flash model), value only: `GEMINI_MODEL=gemini-3.5-flash`. No hard-coded default | Server only |
| `GEMINI_THINKING_LEVEL` | Optional: `minimal`, `low`, `medium`, `high` or `xhigh`. Lower is faster; analyses must finish in about 55s. Unset uses the model's default | Server only |

Without `GEMINI_API_KEY`, `GEMINI_MODEL` or `SUPABASE_SECRET_KEY`, real mode still works for sign-in and history, and "Analyze" returns "Analysis isn't configured on this server yet. No credit was used."

Put them in `.env.local` (never committed) and in Vercel → Project → Settings → Environment Variables.

## Supabase setup

1. **Create a project** at supabase.com. Using a separate project for local development keeps test users and test emails away from production.
2. **Environment:** copy `.env.example` to `.env.local` and fill in `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. **Apply the migrations** in `supabase/migrations/`, in order:
   - Dashboard: **SQL Editor → New query**, paste the contents of `0001_profiles.sql`, **Run**; then the same for `0002_analyses.sql`.
   - Or with the Supabase CLI, if this folder is linked to your project: `supabase db push`.
4. **Auth → Sign In / Providers → Email:** keep *Confirm email* on.
5. **Auth → URL Configuration:**
   - *Site URL*: `http://localhost:3000` for a development project; your production domain (e.g. `https://callproof.vercel.app`) for production.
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

`src/lib/ai/` (all server-side; the modules that touch the Gemini key start with `import "server-only"`):

1. **Preprocess** (`preprocess.ts`): normalize the text, split it into turns, detect `Speaker:` labels, assign stable IDs `T1…Tn`. The model sees `[T12] Customer: …`. The same function runs when a report is displayed, so turn IDs always match.
2. **Schema** (`schema.ts`): one zod schema is the source of truth. It's converted to JSON Schema (unsupported keywords stripped) for Gemini structured output. `PROMPT_VERSION` is stored with every analysis.
3. **Prompt** (`prompt.ts`): the transcript and deal context are marked as untrusted data; empty sections are valid answers; nothing may be invented.
4. **Gemini** (`gemini.ts`): `@google/genai` Interactions API with `response_format` (JSON Schema), `store: false`, optional `thinking_level` from `GEMINI_THINKING_LEVEL`, and a 55-second budget shared by the call and one retry on schema failure. The deadline is enforced in our code, because the SDK doesn't reliably cancel in-flight requests. Array length limits are applied in code, not in the schema: Gemini rejects schemas with `maxItems` on nested arrays ("too many states for serving"). `GEMINI_MODEL` comes from env.
   
   On failure the server logs one sanitized line, e.g. `[analysis <id>] failed code=provider http=404 provider_code=NotFoundError reason="…" model=…`, never including the transcript, model output or API key.
5. **Evidence verification** (`verify.ts`, deterministic, unit-tested): every quote must be a normalized substring of the turn it cites; otherwise the transcript is searched and the turn ID corrected; otherwise the quote is dropped. "Stated" findings left without a verified quote become "Inferred" with low confidence; competitor mentions without one are dropped. Interest level is derived from the score in code. Counts are stored in `result.meta`.

**Lifecycle** (`src/app/actions/analyses.ts`): verify user → validate input → check quota → insert row (`processing`) → pipeline → update row (`completed` or `failed` with a sanitized message). Writes use the secret key and are always scoped to the verified user's id; RLS lets users only read and delete their own rows. Transcript text and model output are never logged.

**Usage:** free 3, starter 30, growth 100, business 250 analyses per UTC calendar month (`src/lib/plans.ts`). Failed analyses don't count. A row stuck in `processing` for more than 3 minutes is treated as failed (`src/lib/usage.ts`).

**Function duration:** `/analyses/new` exports `maxDuration = 60`. Check that your hosting plan allows 60-second functions.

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
    brand/                Logo
    marketing/            Landing page sections
    auth/                 Auth forms and fields
    app/                  App shell, dashboard widgets, transcript form
    shared/               Used across marketing and app (plan cards, finding chips, synthetic badge)
  config/                 Site config, plans, finding categories, app nav
  hooks/                  Form validation timing hook
  lib/                    Data seam (lib/data), auth, Supabase clients, preview switch, samples, validation
  proxy.ts                Session refresh + optimistic route protection
supabase/migrations/      SQL migrations (apply in order)
fixtures/transcripts/     Fictional test transcripts for `npm run fixtures`
scripts/                  node:test unit tests, fixtures runner, RLS check
```

## Design system

All colours, type sizes, radii and shadows live in `src/app/globals.css`. Components use tokens only: no hex values or Tailwind palette classes (`bg-white`, `text-gray-500`, …).

- **Font:** Geist (`next/font/google`). Geist Mono only for transcript turn IDs, timestamps and keyboard hints. Weights 400/500/600 everywhere; only the wordmark is bold.
- **Colour:** cool, untinted neutrals (zinc-like greys on `#FAFAFA`; `#0A0A0B` in dark) with one teal accent (`primary`, `#0F766E`; `#3FA7AE` with dark text in dark mode). Teal is reserved for primary buttons, links, the active nav item, focus rings, the logo mark and the evidence-quote rule. Semantic tokens (`success`, `warning`, `destructive` + `-subtle`) appear only as small badges, icons and thin indicators. `destructive-text` (`#B91C1C`) is used for small text on `destructive-subtle`, where `#DC2626` falls below AA.
- **Contrast:** body and secondary text meet WCAG AA in both themes. `subtle-foreground` passes on `background` and `card` only; on `muted`/`accent` surfaces use `muted-foreground`.
- **Type scale:** `text-display` (56/60, 600, −0.035em, landing hero), `text-landing-h2`, `text-page-title` (24/32), `text-section-title` (16/24), `text-card-title` (14/20), `text-body` (14/22), `text-prose` (15/24, report prose, with `.prose-measure` = 68ch), `text-body-lg` (landing copy), `text-label` (13/20, 500), `text-meta` (13/20), `text-caption` (12/16, 500), `text-metric` (28/32, tabular), `text-button` (14/20, 500). Each sets size, line height, tracking and weight.
- **Surfaces:** cards are border-only (`rounded-xl border bg-card`), no shadows. Only popovers and dialogs have elevation (`shadow-popover`, `shadow-dialog`).
- **`cn()`:** always import from `@/lib/utils`. It's configured to know the custom type scale; the bare `cn` package would drop `text-caption` when merged with a colour class. shadcn's CLI writes `import { cn } from "cn"` into new components, so change that import after `shadcn add`.
- **Report components** (`src/components/report/`): `EvidenceQuote`, `FindingBasis` (Stated vs Inferred), `InterestScore`/`InterestBadge` (0–100; Low 0–39, Medium 40–69, High 70–100, bands in `src/lib/interest.ts`), `FindingCard`.
- **Preview mode:** one switch, `isPreviewMode()` in `src/lib/preview.ts`. Pages read data through `src/lib/data/` and don't know which mode is active. Add `?empty=1` to `/dashboard` or `/analyses` to see the zero-data state.
