-- DBC migration 2026-12-03: remove the 100 free signup credits.
-- Decision: no free generation credits -- credits come only from paid plans
-- and packs, so the business never subsidizes AI provider costs.
-- Safe to run in the Supabase SQL Editor on the existing project.

alter table public.credit_wallets alter column balance set default 0;
alter table public.credit_wallets alter column lifetime_earned set default 0;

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
