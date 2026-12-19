-- Milestone 9: Coach/Campus Orgs, Watchlist, Custom Domains, API Tokens & Webhooks

alter table public.generations
  add column if not exists export_permission boolean not null default false;

create table public.organizations (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  plan       text not null check (plan in ('free', 'campus', 'pro')) default 'campus',
  seat_limit int not null default 50,
  created_at timestamptz not null default now()
);

alter table public.organizations enable row level security;

create table public.org_members (
  id                 uuid primary key default gen_random_uuid(),
  org_id             uuid not null references public.organizations(id) on delete cascade,
  user_id            uuid references public.profiles(id) on delete set null,
  email              text not null,
  display_name       text not null,
  role               text not null check (role in ('owner', 'coach', 'member')) default 'member',
  target_role_family text,
  created_at         timestamptz not null default now(),
  unique (org_id, email)
);

create index org_members_org_id_idx on public.org_members(org_id);
create index org_members_user_id_idx on public.org_members(user_id);

alter table public.org_members enable row level security;

create policy "organizations_member_select" on public.organizations
  for select using (
    exists (
      select 1 from public.org_members m
      where m.org_id = organizations.id and m.user_id = auth.uid()
    )
  );

create policy "org_members_member_select" on public.org_members
  for select using (
    exists (
      select 1 from public.org_members m
      where m.org_id = org_members.org_id and m.user_id = auth.uid()
    )
  );

create policy "org_members_coach_insert" on public.org_members
  for insert with check (
    exists (
      select 1 from public.org_members m
      where m.org_id = org_members.org_id
        and m.user_id = auth.uid()
        and m.role in ('owner', 'coach')
    )
  );

create table public.review_comments (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organizations(id) on delete cascade,
  generation_id  uuid not null references public.generations(id) on delete cascade,
  author_user_id uuid not null references public.profiles(id) on delete cascade,
  member_user_id uuid not null references public.profiles(id) on delete cascade,
  comment        text not null,
  created_at     timestamptz not null default now()
);

create index review_comments_gen_idx on public.review_comments(generation_id);

alter table public.review_comments enable row level security;

create policy "review_comments_org_or_member_select" on public.review_comments
  for select using (
    member_user_id = auth.uid()
    or author_user_id = auth.uid()
    or exists (
      select 1 from public.org_members m
      where m.org_id = review_comments.org_id
        and m.user_id = auth.uid()
        and m.role in ('owner', 'coach')
    )
  );

create policy "review_comments_coach_insert" on public.review_comments
  for insert with check (
    author_user_id = auth.uid()
    and exists (
      select 1 from public.org_members m
      where m.org_id = review_comments.org_id
        and m.user_id = auth.uid()
        and m.role in ('owner', 'coach')
    )
  );

create table public.watchlist (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles(id) on delete cascade,
  company_name    text not null,
  careers_url     text not null,
  notes           text,
  last_checked_at timestamptz,
  created_at      timestamptz not null default now()
);

create index watchlist_user_id_idx on public.watchlist(user_id);

alter table public.watchlist enable row level security;

create policy "watchlist_own" on public.watchlist
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create table public.watchlist_events (
  id           uuid primary key default gen_random_uuid(),
  watchlist_id uuid not null references public.watchlist(id) on delete cascade,
  kind         text not null check (kind in ('funding', 'hiring_post', 'leadership_change', 'layoffs', 'other')),
  source_url   text not null,
  summary      text not null,
  occurred_on  date not null default current_date,
  created_at   timestamptz not null default now()
);

alter table public.watchlist_events enable row level security;

create policy "watchlist_events_own" on public.watchlist_events
  for all using (
    exists (
      select 1 from public.watchlist w
      where w.id = watchlist_events.watchlist_id and w.user_id = auth.uid()
    )
  );

create table public.custom_domains (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references public.profiles(id) on delete cascade,
  domain             text not null unique,
  slug               text not null,
  verified           boolean not null default false,
  verification_token text not null,
  verified_at        timestamptz,
  created_at         timestamptz not null default now()
);

create index custom_domains_user_id_idx on public.custom_domains(user_id);

alter table public.custom_domains enable row level security;

create policy "custom_domains_own" on public.custom_domains
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create table public.api_tokens (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  name         text not null,
  token_hash   text not null unique,
  token_prefix text not null,
  revoked_at   timestamptz,
  created_at   timestamptz not null default now()
);

create index api_tokens_user_id_idx on public.api_tokens(user_id);

alter table public.api_tokens enable row level security;

create policy "api_tokens_own" on public.api_tokens
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create table public.webhook_endpoints (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  url         text not null,
  secret_hash text not null,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create index webhook_endpoints_user_id_idx on public.webhook_endpoints(user_id);

alter table public.webhook_endpoints enable row level security;

create policy "webhook_endpoints_own" on public.webhook_endpoints
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
