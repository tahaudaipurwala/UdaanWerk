-- Milestone 8: Skill Evidence, Debrief Signals, Practice Notes

create table public.skill_evidence (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references public.profiles(id) on delete cascade,
  skill_key          text not null,
  skill_label        text not null,
  evidence_source_id uuid references public.sources(id) on delete set null,
  evidence_kind      text not null check (evidence_kind in ('repo', 'credential', 'achievement', 'manual')),
  strength           int not null check (strength between 1 and 5),
  verified           boolean not null default false,
  created_at         timestamptz not null default now()
);

create index skill_evidence_user_id_idx on public.skill_evidence(user_id);

alter table public.skill_evidence enable row level security;

create policy "skill_evidence_select_own" on public.skill_evidence
  for select using (user_id = auth.uid());
create policy "skill_evidence_insert_own" on public.skill_evidence
  for insert with check (user_id = auth.uid());
create policy "skill_evidence_update_own" on public.skill_evidence
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "skill_evidence_delete_own" on public.skill_evidence
  for delete using (user_id = auth.uid());

create table public.evidence_signals (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles(id) on delete cascade,
  role_family     text not null,
  bullet_id       text not null,
  bullet_text     text not null,
  weight          numeric(5,2) not null default 0,
  resonated_count int not null default 0,
  fell_flat_count int not null default 0,
  updated_at      timestamptz not null default now(),
  unique (user_id, role_family, bullet_id)
);

create index evidence_signals_user_role_idx on public.evidence_signals(user_id, role_family);

alter table public.evidence_signals enable row level security;

create policy "evidence_signals_select_own" on public.evidence_signals
  for select using (user_id = auth.uid());
create policy "evidence_signals_insert_own" on public.evidence_signals
  for insert with check (user_id = auth.uid());
create policy "evidence_signals_update_own" on public.evidence_signals
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "evidence_signals_delete_own" on public.evidence_signals
  for delete using (user_id = auth.uid());

alter table public.applications
  add column if not exists debrief_notes jsonb;

create table public.interview_practice_notes (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  generation_id uuid not null references public.generations(id) on delete cascade,
  question_id   text not null,
  notes         text not null default '',
  updated_at    timestamptz not null default now(),
  unique (user_id, generation_id, question_id)
);

alter table public.interview_practice_notes enable row level security;

create policy "interview_practice_notes_own" on public.interview_practice_notes
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
