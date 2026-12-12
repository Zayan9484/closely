# CallProof

**Turn Every Conversation Into a Business Opportunity.**

CallProof is a SaaS platform for sales conversation intelligence. It analyzes sales call transcripts and surfaces buying signals, pain points, objections, missed revenue, competitor mentions and next steps, each backed by evidence quoted from the transcript.

## Status

| Milestone | Scope | Status |
| --- | --- | --- |
| 1 — Foundation | Next.js app, design system, landing page, auth screens, app shell & dashboard | ✅ Done |
| 1.5 — Design refinement | Manrope + petrol-teal tokens, component pass, dashboard hierarchy, validation timing | ✅ Done |
| 2 — Core | Supabase auth & data, transcript submission, Gemini analysis, reports | Phase A (auth) built — awaiting testing |
| 3 — Monetization | Plans, credit tracking, upgrade flows, Stripe test mode | Not started |
| 4 — Polish & deploy | Journey testing, fixes, Vercel deployment | Not started |

The app runs in **preview mode** with fictional sample data, marked by a small "Preview · sample data" badge. Auth forms validate input but don't create sessions, the transcript form validates but doesn't call the AI, and paid plans are marked "Available soon".

## Stack

- Next.js 16 (App Router, Cache Components, Turbopack)
- React 19, TypeScript
- Tailwind CSS v4, shadcn/ui (Radix primitives, restyled), lucide icons, Manrope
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
```

## Preview vs real mode

One switch, `isPreviewMode()` in `src/lib/preview.ts`: real mode turns on when **both** `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are set. Otherwise the app falls back to preview mode (sample data, a small "Preview · sample data" badge, forms explain that nothing is connected). Restart `npm run dev`, or rebuild, after changing these values: public env vars are inlined at build time.

## Environment variables

| Variable | Where it comes from | Exposure |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` locally; your Vercel URL in production | Public |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Dashboard → Project Settings → API | Public |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Same page: publishable key (`sb_publishable_…`) or the legacy `anon` key | Public (RLS protects data) |
| `SUPABASE_SECRET_KEY` | Same page: secret key (`sb_secret_…`) or the legacy `service_role` key | **Server only** (Phase B) |
| `GEMINI_API_KEY` | Google AI Studio → API keys | **Server only** (Phase B) |
| `GEMINI_MODEL` | A current Gemini model ID you choose. No hard-coded default | Server only (Phase B) |

Put them in `.env.local` (never committed) and in Vercel → Project → Settings → Environment Variables.

## Supabase setup

1. **Create a project** at supabase.com. Using a separate project for local development keeps test users and test emails away from production.
2. **Environment:** copy `.env.example` to `.env.local` and fill in `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. **Apply the migrations** in `supabase/migrations/`, in order:
   - Dashboard: **SQL Editor → New query**, paste the contents of `0001_profiles.sql`, **Run**.
   - Or with the Supabase CLI, if this folder is linked to your project: `supabase db push`.
4. **Auth → Sign In / Providers → Email:** keep *Confirm email* on.
5. **Auth → URL Configuration:**
   - *Site URL*: `http://localhost:3000` for a development project; your production domain (e.g. `https://callproof.vercel.app`) for production.
   - *Redirect URLs*: add `http://localhost:3000/**`, `https://<your-production-domain>/**`, and for Vercel preview deployments `https://*-<your-vercel-team>.vercel.app/**`.
6. **Auth → Email Templates** (links use the SSR token-hash flow handled by `/auth/confirm`):
   - *Confirm signup*: set the link to
     `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next={{ .RedirectTo }}`
   - *Reset password*: set the link to
     `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next={{ .RedirectTo }}`
   
   For example, in the template body: `<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next={{ .RedirectTo }}">Confirm your email</a>`. The app only accepts `next` values on its own origin; recovery links always land on `/reset-password`.
7. **Restart** `npm run dev`. The preview badge disappears and the auth screens talk to Supabase.

> **Email sending:** Supabase's built-in email sender is heavily rate-limited and meant for testing only. Configure custom SMTP (Auth → SMTP Settings) before launch.

## Auth architecture

- `src/proxy.ts` (Next.js 16's renamed middleware) refreshes the session cookie on every request and does optimistic redirects: signed-out users are sent from `/dashboard`, `/analyses/**`, `/settings` and `/billing` to `/login?next=…`; signed-in users are sent away from `/login` and `/signup`.
- The proxy is **not** the security boundary. Every protected Server Component, Server Action and Route Handler re-verifies the user with `supabase.auth.getClaims()` (verifies the JWT signature; `getSession()` is never trusted). See `src/lib/auth.ts`.
- Supabase clients live in `src/lib/supabase/`: `server.ts`, `client.ts`, `admin.ts` (secret key, `server-only`), `proxy.ts`.
- `next` redirect targets go through `safeRedirectPath()` (`src/lib/safe-redirect.ts`), which only allows same-origin paths. Covered by `scripts/tests/safe-redirect.test.ts`.

## Project structure

```
src/
  app/
    (marketing)/          Landing page (/)
    (auth)/               /login, /signup, /forgot-password, /reset-password, /auth/confirm, /auth/error
    actions/              Server Actions (auth)
    (app)/                Authenticated app shell
      dashboard/          /dashboard
      analyses/           /analyses, /analyses/new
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
scripts/tests/            node:test unit tests
```

## Design system

All colours, type sizes, radii and shadows live in `src/app/globals.css`. Components use tokens only: no hex values or Tailwind palette classes (`bg-white`, `text-gray-500`, …).

- **Font:** Manrope (`next/font/google`). Geist Mono only for timestamps, transcript turn IDs and keyboard hints. Weights 400/500/600 in the app; 700 only for the landing hero and the wordmark.
- **Colour:** warm neutrals + one accent, petrol teal (`primary`). Teal is reserved for primary buttons, links, the active nav item, focus rings, the logo mark and the evidence-quote rule. Semantic tokens (`success`, `warning`, `destructive` + `-subtle`) appear only as small badges, icons and thin indicators.
- **Type scale:** `text-display`, `text-landing-h2`, `text-page-title`, `text-section-title`, `text-card-title`, `text-body`, `text-body-lg`, `text-label`, `text-meta`, `text-caption`, `text-metric`, `text-button`. Each sets size, line height, tracking and weight.
- **Surfaces:** cards are border-only (`rounded-xl border bg-card`), no shadows. Only popovers and dialogs have elevation (`shadow-popover`, `shadow-dialog`).
- **`cn()`:** always import from `@/lib/utils`. It's configured to know the custom type scale; the bare `cn` package would drop `text-caption` when merged with a colour class. shadcn's CLI writes `import { cn } from "cn"` into new components, so change that import after `shadcn add`.
- **Report components** (`src/components/report/`): `EvidenceQuote`, `FindingBasis` (Stated vs Inferred), `InterestScore`/`InterestBadge` (0–100; Low 0–39, Medium 40–69, High 70–100, bands in `src/lib/interest.ts`), `FindingCard`.
- **Preview mode:** one switch, `isPreviewMode()` in `src/lib/preview.ts`. Pages read data through `src/lib/data/` and don't know which mode is active. Add `?empty=1` to `/dashboard` or `/analyses` to see the zero-data state.
