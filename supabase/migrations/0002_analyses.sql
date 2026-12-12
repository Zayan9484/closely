-- CallProof — 0002: analyses
--
-- One row per analyzed conversation.
--
-- RLS: users may SELECT and DELETE their own rows only. There are deliberately
-- NO insert/update policies. All writes go through the server with the secret
-- key, after verifying the user and always scoping by that user's id. This
-- stops a user from editing their own results or flipping `status` to dodge
-- usage limits.

create table if not exists public.analyses (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users (id) on delete cascade,
  title               text not null check (char_length(title) between 1 and 120),
  prospect_company    text check (char_length(prospect_company) <= 120),
  deal_context        text check (char_length(deal_context) <= 1000),
  transcript          text not null check (char_length(transcript) between 200 and 60000),
  status              text not null default 'processing'
                      check (status in ('processing', 'completed', 'failed')),
  result              jsonb,
  interest_score      smallint check (interest_score between 0 and 100),
  buying_signal_count integer not null default 0 check (buying_signal_count >= 0),
  model               text,
  prompt_version      text,
  error_message       text check (char_length(error_message) <= 500),
  created_at          timestamptz not null default now(),
  completed_at        timestamptz
);

comment on table public.analyses is 'Sales conversation analyses. Writes are server-side only (secret key).';

create index if not exists analyses_user_id_created_at_idx
  on public.analyses (user_id, created_at desc);

alter table public.analyses enable row level security;

drop policy if exists "Users can read their own analyses" on public.analyses;
create policy "Users can read their own analyses"
  on public.analyses
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own analyses" on public.analyses;
create policy "Users can delete their own analyses"
  on public.analyses
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
