-- Closely — 0008: call-platform integrations (Retell AI) and imported calls
--
-- 1. integrations: one row per user and provider. Holds the customer's
--    provider API key, ENCRYPTED by the server (AES-256-GCM with the
--    server-only INTEGRATIONS_ENCRYPTION_KEY; see src/lib/integrations/crypto.ts).
--    Users may read their own connection metadata, but NOT the ciphertext:
--    table-level SELECT is revoked from the API roles and only the metadata
--    columns are granted back. Columns added later stay unreadable until
--    granted. No insert/update/delete policies: the server writes with the
--    secret key, always scoped by the verified user's id.
--
-- 2. imported_calls: call transcripts imported from the provider. Importing
--    never analyzes anything: analysis_id links the analysis the user started
--    for a call (null until then, and again if that analysis is deleted).
--    Users may read their own rows; writes are server-side only.
--
-- 3. analyses.source gains 'retell'.

create table if not exists public.integrations (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users (id) on delete cascade,
  provider          text not null check (provider in ('retell')),
  -- "v1.<iv>.<tag>.<ciphertext>" (base64url). Never sent to the browser.
  encrypted_key     text not null check (char_length(encrypted_key) <= 2000),
  connected_at      timestamptz not null default now(),
  last_synced_at    timestamptz,
  -- Calls imported by the last sync.
  last_sync_count   integer check (last_sync_count >= 0),
  unique (user_id, provider)
);

comment on table public.integrations is 'Connected call platforms. encrypted_key is server-only (column grants).';

alter table public.integrations enable row level security;

revoke all on public.integrations from anon, authenticated;
grant select (id, user_id, provider, connected_at, last_synced_at, last_sync_count)
  on public.integrations to authenticated;

drop policy if exists "Users can read their own integrations" on public.integrations;
create policy "Users can read their own integrations"
  on public.integrations
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.imported_calls (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references auth.users (id) on delete cascade,
  provider             text not null check (provider in ('retell')),
  external_id          text not null check (char_length(external_id) between 1 and 200),
  agent_name           text check (char_length(agent_name) <= 200),
  started_at           timestamptz not null,
  duration_seconds     integer check (duration_seconds between 0 and 86400),
  direction            text check (direction in ('inbound', 'outbound', 'web')),
  from_number          text check (char_length(from_number) <= 40),
  to_number            text check (char_length(to_number) <= 40),
  call_status          text check (char_length(call_status) <= 40),
  disconnection_reason text check (char_length(disconnection_reason) <= 100),
  -- "Rep: …" / "Customer: …" lines. Cut to 60,000 characters when analyzed.
  transcript           text not null check (char_length(transcript) between 1 and 200000),
  -- Lets the calls list tell too-short calls apart without reading transcripts.
  transcript_chars     integer generated always as (char_length(transcript)) stored,
  analysis_id          uuid references public.analyses (id) on delete set null,
  imported_at          timestamptz not null default now(),
  unique (user_id, provider, external_id)
);

comment on table public.imported_calls is 'Call transcripts imported from connected platforms. Writes are server-side only (secret key).';

create index if not exists imported_calls_user_started_idx
  on public.imported_calls (user_id, started_at desc);
create index if not exists imported_calls_analysis_id_idx
  on public.imported_calls (analysis_id) where analysis_id is not null;

alter table public.imported_calls enable row level security;

drop policy if exists "Users can read their own imported calls" on public.imported_calls;
create policy "Users can read their own imported calls"
  on public.imported_calls
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

alter table public.analyses drop constraint if exists analyses_source_check;
alter table public.analyses add constraint analyses_source_check
  check (source in ('paste', 'file', 'recording', 'retell'));
