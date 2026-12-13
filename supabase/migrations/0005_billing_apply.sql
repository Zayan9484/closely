-- Closely — 0005: apply Paddle subscription events atomically
--
-- Paddle can send several events for one subscription within milliseconds
-- (created, activated, updated) and doesn't guarantee their order. Reading
-- the row, comparing and writing in separate calls let an older event land
-- last. This function does it in one transaction, one user at a time:
--
-- 1. take a per-user advisory lock (concurrent events for a user queue up);
-- 2. compare with the row as it is now:
--    - same subscription: skip events older than last_event_at ('stale_event');
--    - another live subscription: an ending one ('canceled'/'paused') doesn't
--      touch it ('other_subscription'); an older one is skipped ('stale_event');
-- 3. upsert subscriptions and set profiles.plan together.
--
-- The same rules are in decideApply() (src/lib/billing/webhook.ts), which the
-- unit tests exercise. Only the server's secret key may call it.

create or replace function public.apply_paddle_subscription(
  p_user_id               uuid,
  p_customer_id           text,
  p_subscription_id       text,
  p_status                text,
  p_plan                  text,
  p_price_id              text,
  p_period_start          timestamptz,
  p_period_end            timestamptz,
  p_cancel_at_period_end  boolean,
  p_event_at              timestamptz,
  p_profile_plan          text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_existing public.subscriptions%rowtype;
begin
  perform pg_advisory_xact_lock(hashtextextended('closely-billing:' || p_user_id::text, 0));

  select * into v_existing from public.subscriptions where user_id = p_user_id;

  if found then
    if v_existing.paddle_subscription_id = p_subscription_id then
      if v_existing.last_event_at is not null and p_event_at < v_existing.last_event_at then
        return 'stale_event';
      end if;
    elsif v_existing.status in ('active', 'trialing', 'past_due', 'paused') then
      if p_status in ('canceled', 'paused') then
        return 'other_subscription';
      end if;
      if v_existing.last_event_at is not null and p_event_at < v_existing.last_event_at then
        return 'stale_event';
      end if;
    end if;
  end if;

  insert into public.subscriptions as s (
    user_id, paddle_customer_id, paddle_subscription_id, status, plan, price_id,
    current_period_start, current_period_end, cancel_at_period_end, last_event_at, updated_at
  ) values (
    p_user_id, p_customer_id, p_subscription_id, p_status, p_plan, p_price_id,
    p_period_start, p_period_end, p_cancel_at_period_end, p_event_at, now()
  )
  on conflict (user_id) do update set
    paddle_customer_id     = excluded.paddle_customer_id,
    paddle_subscription_id = excluded.paddle_subscription_id,
    status                 = excluded.status,
    plan                   = excluded.plan,
    price_id               = excluded.price_id,
    current_period_start   = excluded.current_period_start,
    current_period_end     = excluded.current_period_end,
    cancel_at_period_end   = excluded.cancel_at_period_end,
    last_event_at          = excluded.last_event_at,
    updated_at             = now();

  update public.profiles set plan = p_profile_plan where id = p_user_id;

  return 'applied';
end;
$$;

comment on function public.apply_paddle_subscription is 'Paddle webhook: atomically apply a subscription state and set profiles.plan. Server (secret key) only.';

revoke execute on function public.apply_paddle_subscription(uuid, text, text, text, text, text, timestamptz, timestamptz, boolean, timestamptz, text) from public, anon, authenticated;
grant execute on function public.apply_paddle_subscription(uuid, text, text, text, text, text, timestamptz, timestamptz, boolean, timestamptz, text) to service_role;
