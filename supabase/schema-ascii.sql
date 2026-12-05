-- ============================================================================
-- DBC - Digital Business Creation - production schema (Supabase / Postgres)
-- Project: "dbc" - Org: Digital Business Creation
--
-- Apply: Supabase Dashboard -> SQL Editor -> paste & run (or `supabase db push`
-- once the project is linked). Safe to run once on a fresh project.
--
-- Security model: every table has Row Level Security ENABLED and policies keyed
-- to auth.uid(), so a signed-in user can only ever see/touch their own rows.
-- The Stripe webhook uses the service-role key (bypasses RLS) server-side only.
-- ============================================================================

create extension if not exists "pgcrypto";

-- -- profiles ----------------------------------------------------------------
-- One row per authenticated user; id == auth.users.id
create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  email         text,
  display_name  text,
  plan          text not null default 'starter'
                check (plan in ('starter', 'pro', 'agency', 'white_label')),
  stripe_customer_id text unique,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- -- projects ----------------------------------------------------------------
-- A member's digital-business project, tracked through the 7-step system.
create table if not exists public.projects (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  name          text not null,
  blueprint     text not null default 'other'
                check (blueprint in ('coach', 'creator', 'agency', 'other')),
  current_step  int  not null default 1 check (current_step between 1 and 7),
  -- Per-step task completion, e.g. {"1": [true,false,...], ...} (35 tasks total)
  task_state    jsonb not null default '{}'::jsonb,
  notes         text not null default '',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists projects_user_id_idx on public.projects (user_id);

-- -- credit_wallets ----------------------------------------------------------
-- One wallet per user. New wallets start at 0 credits (decided 2026-12-03: no free generation credits - the business cannot subsidize provider costs; credits come only from paid plans and packs).
create table if not exists public.credit_wallets (
  user_id         uuid primary key references public.profiles (id) on delete cascade,
  balance         int not null default 0 check (balance >= 0),
  lifetime_earned int not null default 0 check (lifetime_earned >= 0),
  lifetime_spent  int not null default 0   check (lifetime_spent  >= 0),
  updated_at      timestamptz not null default now()
);

-- -- credit_transactions -----------------------------------------------------
-- Append-only ledger. kind: grant | pack_purchase | subscription_grant |
-- spend | refund. `reference` holds the Stripe event/session id or tool run id
-- and is UNIQUE per (kind, reference) so webhook retries never double-credit.
create table if not exists public.credit_transactions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  kind        text not null check (kind in
              ('grant', 'pack_purchase', 'subscription_grant', 'spend', 'refund')),
  amount      int not null,               -- signed: + credits in, - credits out
  balance_after int not null,
  description text not null default '',
  reference   text,
  created_at  timestamptz not null default now(),
  unique (kind, reference)
);
create index if not exists credit_transactions_user_id_idx
  on public.credit_transactions (user_id, created_at desc);

-- -- subscriptions -----------------------------------------------------------
-- Mirror of the user's Stripe subscription state (source of truth = Stripe;
-- this table is kept in sync by the webhook for fast app-side reads).
create table if not exists public.subscriptions (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null references public.profiles (id) on delete cascade,
  stripe_subscription_id text unique not null,
  stripe_customer_id     text not null,
  plan                   text not null check (plan in ('pro', 'agency', 'white_label')),
  billing_interval       text not null check (billing_interval in ('month', 'year')),
  status                 text not null,  -- active | trialing | past_due | canceled | ...
  current_period_end     timestamptz,
  cancel_at_period_end   boolean not null default false,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);
create index if not exists subscriptions_user_id_idx on public.subscriptions (user_id);

-- ============================================================================
-- Row Level Security - enable on every table, then owner-only policies.
-- ============================================================================
alter table public.profiles            enable row level security;
alter table public.projects            enable row level security;
alter table public.credit_wallets      enable row level security;
alter table public.credit_transactions enable row level security;
alter table public.subscriptions       enable row level security;

-- profiles: read/update own row only (inserts happen via trigger below)
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- projects: full CRUD on own rows
create policy "projects_all_own" on public.projects
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- credit_wallets: READ-ONLY for users. All writes go through server-side
-- functions / the service role so balances can't be edited from the client.
create policy "wallets_select_own" on public.credit_wallets
  for select using (auth.uid() = user_id);

-- credit_transactions: READ-ONLY ledger for users (append-only, server-written)
create policy "transactions_select_own" on public.credit_transactions
  for select using (auth.uid() = user_id);

-- subscriptions: READ-ONLY for users (webhook-maintained)
create policy "subscriptions_select_own" on public.subscriptions
  for select using (auth.uid() = user_id);

-- ============================================================================
-- New-user bootstrap: profile + wallet at 0 credits. No welcome grant (see above).
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (id) do nothing;

  insert into public.credit_wallets (user_id, balance, lifetime_earned)
  values (new.id, 0, 0)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- Atomic wallet mutation - the ONLY way credits move.
-- Used by: Stripe webhook (grants/purchases), tool runs (spend), refunds.
-- Runs as security definer; call it from server code / service role only.
-- Execute is revoked from anon/authenticated below (pass 2): browser clients
-- can never move credits directly. Server actions verify the session first,
-- then call this via the service-role client.
-- Lifetime accounting: refunds restore the balance WITHOUT counting as
-- "earned", and they reduce lifetime_spent by the refunded amount.
-- ============================================================================
create or replace function public.apply_credit_transaction(
  p_user_id     uuid,
  p_kind        text,
  p_amount      int,          -- signed
  p_description text,
  p_reference   text
)
returns int                     -- new balance
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance int;
begin
  -- Idempotency: same (kind, reference) already applied -> return balance.
  if p_reference is not null and exists (
    select 1 from public.credit_transactions
    where kind = p_kind and reference = p_reference
  ) then
    select balance into v_balance from public.credit_wallets where user_id = p_user_id;
    return v_balance;
  end if;

  update public.credit_wallets
     set balance         = balance + p_amount,
         lifetime_earned = lifetime_earned +
           (case when p_kind = 'refund' then 0 else greatest(p_amount, 0) end),
         lifetime_spent  = lifetime_spent +
           (case when p_kind = 'refund' then -greatest(p_amount, 0)
                 when p_amount < 0     then -p_amount
                 else 0 end),
         updated_at      = now()
   where user_id = p_user_id
  returning balance into v_balance;

  if v_balance is null then
    raise exception 'wallet not found for user %', p_user_id;
  end if;
  if v_balance < 0 then
    raise exception 'insufficient credits';
  end if;

  insert into public.credit_transactions
    (user_id, kind, amount, balance_after, description, reference)
  values (p_user_id, p_kind, p_amount, v_balance, p_description, p_reference);

  return v_balance;
end;
$$;

-- -- Lock down the credit function (pass 2) ---------------------------------
-- Only the service role (server-side: webhook + session-checked server
-- actions) may execute apply_credit_transaction. Direct client calls from
-- anon/authenticated are denied, so credits can never be forged from a
-- browser, even though the function is security-definer.
revoke execute on function public.apply_credit_transaction(uuid, text, int, text, text)
  from public, anon, authenticated;
grant execute on function public.apply_credit_transaction(uuid, text, int, text, text)
  to service_role;
