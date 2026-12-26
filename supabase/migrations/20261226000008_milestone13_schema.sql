-- Milestone 13: Referrals, Paywall Objections & Trial Tracking

alter table public.profiles
  add column if not exists referral_code text unique,
  add column if not exists trial_started_at timestamptz,
  add column if not exists trial_ends_at timestamptz;

create table public.referrals (
  id               uuid primary key default gen_random_uuid(),
  referrer_user_id uuid not null references public.profiles(id) on delete cascade,
  referred_user_id uuid not null unique references public.profiles(id) on delete cascade,
  activated_at     timestamptz,
  reward_granted   boolean not null default false,
  created_at       timestamptz not null default now()
);

alter table public.referrals enable row level security;

create policy "referrals_select_own" on public.referrals
  for select using (
    referrer_user_id = auth.uid() or referred_user_id = auth.uid()
  );

create table public.paywall_objections (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  moment     text not null,
  reason     text not null,
  created_at timestamptz not null default now()
);

alter table public.paywall_objections enable row level security;

create policy "paywall_objections_own" on public.paywall_objections
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
