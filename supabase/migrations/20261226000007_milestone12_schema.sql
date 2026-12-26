-- Milestone 12: Retention, Weekly Value Email, Re-engagement & Starred Generations

alter table public.profiles
  add column if not exists last_visited_at timestamptz not null default now(),
  add column if not exists email_unsubscribed boolean not null default false,
  add column if not exists unsubscribe_token text;

create table public.reengagement_log (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  stage      text not null check (stage in ('day3', 'day7', 'day14', 'day30')),
  sent_at    timestamptz not null default now(),
  stopped_at timestamptz,
  unique (user_id, stage)
);

alter table public.reengagement_log enable row level security;

create policy "reengagement_log_own" on public.reengagement_log
  for select using (user_id = auth.uid());
