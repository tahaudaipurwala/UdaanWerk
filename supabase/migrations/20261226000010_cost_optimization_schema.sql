-- Cost Optimization & Semantic Caching Schema
create table if not exists public.llm_cache (
  key text primary key,
  provider text not null,
  model text not null,
  prompt_hash text not null,
  response jsonb not null,
  tokens_in int not null default 0,
  tokens_out int not null default 0,
  hit_count int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists llm_cache_created_at_idx on public.llm_cache (created_at);
create index if not exists llm_cache_prompt_hash_idx on public.llm_cache (prompt_hash);

alter table public.llm_cache enable row level security;
-- Service-role only: no client-facing RLS policies on llm_cache so cached prompts are never exposed to other users.

alter table public.profiles
  add column if not exists cache_opted_in boolean not null default false;
