-- Closely — 0004: billing (Paddle Billing)
--
-- subscriptions: one row per user, mirroring their Paddle subscription.
-- paddle_events: every processed Paddle webhook event id (idempotency).
--
-- Only the webhook handler writes here, with the secret key (admin client).
-- RLS: users may SELECT their own subscription row only; no insert, update
-- or delete policies. paddle_events has RLS on and no policies at all, so
-- nobody but the secret key can read or write it.
--
-- profiles.plan stays the single field the quota reads. The webhook handler
-- updates it from verified Paddle events; the client never does.

create table if not exists public.subscriptions (
  user_id                 uuid primary key references auth.users (id) on delete cascade,
  paddle_customer_id      text not null,
  paddle_subscription_id  text not null unique,
  status                  text not null
                          check (status in ('active', 'trialing', 'past_due', 'paused', 'canceled')),
  plan                    text not null
                          check (plan in ('starter', 'growth', 'business')),
  price_id                text not null,
  current_period_start    timestamptz,
  current_period_end      timestamptz,
  cancel_at_period_end    boolean not null default false,
  -- occurred_at of the newest Paddle event applied to this row. Paddle
  -- doesn't guarantee delivery order; older events are ignored.
  last_event_at           timestamptz,
  updated_at              timestamptz not null default now()
);

comment on table public.subscriptions is 'Paddle subscription per user. Written only by the Paddle webhook handler (secret key).';

alter table public.subscriptions enable row level security;

drop policy if exists "Users can read their own subscription" on public.subscriptions;
create policy "Users can read their own subscription"
  on public.subscriptions
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.paddle_events (
  event_id     text primary key,
  event_type   text not null,
  received_at  timestamptz not null default now()
);

comment on table public.paddle_events is 'Processed Paddle webhook events (idempotency). No user access.';

alter table public.paddle_events enable row level security;
-- Deliberately no policies: only the secret key (which bypasses RLS) can use it.
revoke all on table public.paddle_events from anon, authenticated;
