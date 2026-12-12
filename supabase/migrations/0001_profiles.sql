-- CallProof — 0001: user profiles
--
-- One row per auth user, created automatically on sign-up.
-- Users can read their own row only. There are deliberately NO insert/update/
-- delete policies: the plan is changed server-side (Milestone 3), never by the
-- user, and the row is created by the trigger below.

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text check (char_length(full_name) <= 80),
  plan        text not null default 'free'
              check (plan in ('free', 'starter', 'growth', 'business')),
  created_at  timestamptz not null default now()
);

comment on table public.profiles is 'CallProof user profile. Plan changes are server-side only.';

alter table public.profiles enable row level security;

drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

-- Create a profile whenever a user signs up.
-- security definer: runs with the owner's rights so it can write to
-- public.profiles despite RLS. search_path = '' forces fully qualified names.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    nullif(left(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 80), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- The trigger function must not be callable directly through the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
