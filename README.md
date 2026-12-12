# CallProof

**Turn Every Conversation Into a Business Opportunity.**

CallProof is a SaaS platform for sales conversation intelligence. It analyzes sales call transcripts and surfaces buying signals, pain points, objections, missed revenue, competitor mentions and next steps, each backed by evidence quoted from the transcript.

## Status

| Milestone | Scope | Status |
| --- | --- | --- |
| 1 — Foundation | Next.js app, design system, landing page, auth screens, app shell & dashboard | ✅ Done |
| 1.5 — Design refinement | Manrope + petrol-teal tokens, component pass, dashboard hierarchy, validation timing | ✅ Done |
| 2 — Core | Supabase auth & data, transcript submission, Gemini analysis, reports | Not started |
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

Copy `.env.example` to `.env.local` when you reach Milestone 2. Milestone 1 needs no environment variables.

## Project structure

```
src/
  app/
    (marketing)/          Landing page (/)
    (auth)/               /login, /signup, /forgot-password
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
  lib/                    Data seam (lib/data), preview switch, interest bands, samples, validation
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
