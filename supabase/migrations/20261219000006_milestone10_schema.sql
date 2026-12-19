-- Milestone 10: Billing, Compliance, Funnel, Support, Feature Flags & Cost Guardrails

alter table public.generations
  add column if not exists cost_usd_estimate numeric(10,6) not null default 0,
  add column if not exists starred boolean not null default false;

create table public.subscriptions (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null unique references public.profiles(id) on delete cascade,
  stripe_customer_id     text,
  stripe_subscription_id text,
  plan                   text not null check (plan in ('free', 'pro', 'team')) default 'free',
  status                 text not null check (status in ('active', 'past_due', 'canceled', 'trialing')) default 'active',
  seats                  int not null default 1,
  current_period_end     timestamptz,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

alter table public.subscriptions enable row level security;

create policy "subscriptions_select_own" on public.subscriptions
  for select using (user_id = auth.uid());

create table public.dsar_requests (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  kind          text not null check (kind in ('export', 'delete')),
  status        text not null check (status in ('pending', 'confirmed', 'completed')) default 'pending',
  confirm_token text,
  created_at    timestamptz not null default now(),
  completed_at  timestamptz
);

alter table public.dsar_requests enable row level security;

create policy "dsar_requests_own" on public.dsar_requests
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create table public.funnel_events (
  id         bigserial primary key,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  step       text not null check (step in (
    'signup', 'connect_github', 'upload_linkedin', 'add_first_credential',
    'first_generation_started', 'first_generation_completed',
    'first_export', 'first_share_link', 'first_cover_letter', 'first_application'
  )),
  metadata   jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index funnel_events_user_id_idx on public.funnel_events(user_id);

alter table public.funnel_events enable row level security;

create policy "funnel_events_own" on public.funnel_events
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create table public.feedback (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references public.profiles(id) on delete set null,
  route       text not null,
  last_action text,
  message     text not null,
  created_at  timestamptz not null default now()
);

alter table public.feedback enable row level security;

create policy "feedback_insert_any" on public.feedback
  for insert with check (user_id is null or user_id = auth.uid());

create table public.feature_flags (
  key            text primary key,
  enabled        boolean not null default false,
  rollout_pct    int not null default 0 check (rollout_pct between 0 and 100),
  user_allowlist text[] not null default '{}',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

alter table public.feature_flags enable row level security;

create policy "feature_flags_read_all" on public.feature_flags
  for select using (true);

create table public.experiment_assignments (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.profiles(id) on delete cascade,
  experiment_key text not null,
  variant        text not null,
  created_at     timestamptz not null default now(),
  unique (user_id, experiment_key)
);

alter table public.experiment_assignments enable row level security;

create policy "experiment_assignments_own" on public.experiment_assignments
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
