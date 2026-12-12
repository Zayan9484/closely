# CallProof

**Turn Every Conversation Into a Business Opportunity.**

CallProof is a SaaS platform for sales conversation intelligence. It analyses sales call transcripts and surfaces buying signals, pain points, objections, missed revenue, competitor mentions and next steps, each backed by evidence quoted from the transcript.

## Status

| Milestone | Scope | Status |
| --- | --- | --- |
| 1 — Foundation | Next.js app, design system, landing page, auth screens, app shell & dashboard | ✅ Done |
| 2 — Core | Supabase auth & data, transcript submission, Gemini analysis, reports | Not started |
| 3 — Monetization | Plans, credit tracking, upgrade flows, Stripe test mode | Not started |
| 4 — Polish & deploy | Journey testing, fixes, Vercel deployment | Not started |

The app runs in **preview mode** for now. Auth forms validate input but don't create sessions, the transcript form validates but doesn't call the AI, and billing upgrades are turned off. Each of these says so in the UI.

## Stack

- Next.js 16 (App Router, Cache Components, Turbopack)
- React 19, TypeScript
- Tailwind CSS v4, shadcn/ui (Radix primitives, "nova" style), lucide icons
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
    globals.css           Design tokens (colour, radius, shadows, signal colours)
    not-found.tsx
  components/
    ui/                   shadcn/ui primitives (generated; edit sparingly)
    brand/                Logo
    marketing/            Landing page sections
    auth/                 Auth forms and fields
    app/                  App shell, dashboard widgets, transcript form
    shared/               Used across marketing and app (plan cards, finding chips, synthetic badge)
  config/                 Site config, plans, finding categories, app nav
  lib/                    Account summary, samples, validation helpers
```

## Design system notes

- **Neutrals** are a cool "ink" scale. **Brand** (`brand`) is a verified green, used sparingly.
- **Signal colours** (`buying`, `pain`, `objection`, `opportunity`, `competitor`, `intent`) encode finding categories everywhere. Definitions are in `src/config/findings.ts`.
- `.mark-evidence` is the highlighter treatment for transcript quotes. `.eyebrow` is the small mono label.
- Anything synthetic carries a `<SyntheticBadge />`. Sample data must never be presented as real customer activity.
