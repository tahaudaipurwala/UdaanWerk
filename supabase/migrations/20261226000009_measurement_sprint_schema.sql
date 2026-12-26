-- Measurement Sprint: Session Notes, Support Inbox & Feedback Categorization

create table public.session_notes (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid references public.profiles(id) on delete set null,
  observer_email text not null,
  route          text not null,
  friction_point text not null,
  verbatim_quote text not null,
  severity       text not null check (severity in ('blocker', 'friction', 'nit')),
  created_at     timestamptz not null default now()
);

create index session_notes_route_idx on public.session_notes(route);
create index session_notes_user_id_idx on public.session_notes(user_id);

alter table public.session_notes enable row level security;
-- INTENTIONAL: no user policies. Session notes are admin-only via service-role.

create table public.support_threads (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references public.profiles(id) on delete set null,
  subject    text not null,
  category   text not null check (category in ('onboarding', 'output_quality', 'bug', 'feature_request', 'billing', 'other')) default 'other',
  status     text not null check (status in ('open', 'answered', 'closed')) default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.support_threads enable row level security;
-- INTENTIONAL: admin-only via service-role.

create table public.support_messages (
  id         bigserial primary key,
  thread_id  uuid not null references public.support_threads(id) on delete cascade,
  direction  text not null check (direction in ('inbound', 'outbound')),
  body       text not null,
  created_at timestamptz not null default now()
);

alter table public.support_messages enable row level security;

alter table public.feedback
  add column if not exists category text,
  add column if not exists count_toward_m11 boolean not null default false;
