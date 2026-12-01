-- Speak Quest player learning memory
create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  player_key text not null unique,
  name text not null default '',
  mastered_ids text[] not null default '{}',
  review_ids text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create index if not exists players_player_key_idx on public.players (player_key);

alter table public.players enable row level security;

-- Demo/open policies (tighten for production auth)
create policy "players_select_all"
  on public.players for select
  using (true);

create policy "players_upsert_all"
  on public.players for insert
  with check (true);

create policy "players_update_all"
  on public.players for update
  using (true)
  with check (true);
