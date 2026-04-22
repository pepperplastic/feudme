-- FeudMe schema
-- Paste into Supabase SQL Editor and run.

create extension if not exists "pgcrypto";

-- Debates
create table if not exists public.debates (
  id uuid primary key default gen_random_uuid(),
  motion text not null,
  side_a_name text,
  side_b_name text,
  share_token text not null unique,
  status text not null default 'awaiting_opponent',
  created_at timestamptz not null default now()
);

create index if not exists debates_share_token_idx on public.debates (share_token);

-- Turns
create table if not exists public.turns (
  id uuid primary key default gen_random_uuid(),
  debate_id uuid not null references public.debates(id) on delete cascade,
  side text not null check (side in ('A', 'B')),
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists turns_debate_id_idx on public.turns (debate_id, created_at);

-- Rulings
create table if not exists public.rulings (
  id uuid primary key default gen_random_uuid(),
  debate_id uuid not null references public.debates(id) on delete cascade,
  turn_id uuid not null references public.turns(id) on delete cascade unique,
  fallacies jsonb not null default '[]'::jsonb,
  unsupported_claims jsonb not null default '[]'::jsonb,
  strengths jsonb not null default '[]'::jsonb,
  prompt_to_opponent text,
  created_at timestamptz not null default now()
);

create index if not exists rulings_debate_id_idx on public.rulings (debate_id, created_at);

-- Row Level Security
-- Anyone with the share link can read and write; this is fine for MVP.
-- Before scaling: tighten to require session-based identity and add rate limits.

alter table public.debates enable row level security;
alter table public.turns enable row level security;
alter table public.rulings enable row level security;

drop policy if exists "debates_anon_all" on public.debates;
create policy "debates_anon_all" on public.debates for all using (true) with check (true);

drop policy if exists "turns_anon_all" on public.turns;
create policy "turns_anon_all" on public.turns for all using (true) with check (true);

drop policy if exists "rulings_anon_all" on public.rulings;
create policy "rulings_anon_all" on public.rulings for all using (true) with check (true);

-- Enable Realtime on these tables
alter publication supabase_realtime add table public.debates;
alter publication supabase_realtime add table public.turns;
alter publication supabase_realtime add table public.rulings;
