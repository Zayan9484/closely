-- Closely — 0003: usage ledger
--
-- One row per analysis that consumed a credit (written when the analysis
-- completes). The row stays when the analysis is deleted, so deleting an
-- analysis doesn't give the credit back. Failed analyses never get a row.
--
-- RLS: users may SELECT their own rows only. There are deliberately NO
-- insert/update/delete policies: writes go through the server with the
-- secret key.

create table if not exists public.usage_events (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  -- Kept (set to null) when the analysis is deleted.
  analysis_id  uuid unique references public.analyses (id) on delete set null,
  -- The analysis's creation time: decides which month the credit belongs to.
  created_at   timestamptz not null default now()
);

comment on table public.usage_events is 'Credits consumed per user. Survives analysis deletion. Writes are server-side only (secret key).';

create index if not exists usage_events_user_id_created_at_idx
  on public.usage_events (user_id, created_at desc);

alter table public.usage_events enable row level security;

drop policy if exists "Users can read their own usage" on public.usage_events;
create policy "Users can read their own usage"
  on public.usage_events
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Backfill: every completed analysis that still exists has used a credit.
insert into public.usage_events (user_id, analysis_id, created_at)
select a.user_id, a.id, a.created_at
from public.analyses a
where a.status = 'completed'
on conflict (analysis_id) do nothing;
