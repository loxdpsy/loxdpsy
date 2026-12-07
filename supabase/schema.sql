-- ============================================================================
-- supabase/schema.sql — loxdpsy.github.io Arcade Global Leaderboard & Players
-- Safe, idempotent migration using isolated `loxdpsy_*` table/function names.
-- Paste & run in Supabase SQL Editor:
--   Project: Atlas agent (abdiyqxyrajgttdpotkm) or any fresh Supabase project
--   Dashboard -> SQL Editor -> New Query -> Paste -> Run
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Registered player profiles (lightweight username tracking, no email PII)
create table if not exists public.loxdpsy_players (
  id uuid primary key default gen_random_uuid(),
  username text not null,
  username_lower text generated always as (lower(username)) stored,
  favorite_page text not null default 'genshin',
  games_played integer not null default 0 check (games_played >= 0),
  total_score bigint not null default 0 check (total_score >= 0),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  constraint loxdpsy_players_username_len check (char_length(username) between 2 and 16),
  constraint loxdpsy_players_username_fmt check (username ~ '^[A-Za-z0-9_.\- ]+$'),
  constraint loxdpsy_players_page_chk check (favorite_page in ('genshin', 'skirk', 'asta', 'dontoliver', 'etherealmber')),
  constraint loxdpsy_players_username_uniq unique (username_lower)
);

-- 2. All verified mini-game score & Porsche lap time submissions
create table if not exists public.loxdpsy_scores (
  id bigint generated always as identity primary key,
  player_id uuid references public.loxdpsy_players(id) on delete set null,
  username text not null,
  game text not null,
  mode text not null,
  score integer not null default 0 check (score >= 0 and score <= 5000000),
  time_ms integer check (time_ms is null or (time_ms >= 5000 and time_ms <= 3600000)),
  combo integer not null default 0 check (combo >= 0 and combo <= 10000),
  meta jsonb not null default '{}'::jsonb,
  -- Normalised name, stored so every board / rate-limit query can be served by
  -- a single index instead of computing lower(username) per row.
  username_lower text generated always as (lower(username)) stored,
  created_at timestamptz not null default now(),
  constraint loxdpsy_scores_username_len check (char_length(username) between 2 and 16),
  constraint loxdpsy_scores_username_fmt check (username ~ '^[A-Za-z0-9_.\- ]+$'),
  constraint loxdpsy_scores_game_chk check (game in ('paimon', 'skirk', 'asta', 'nitrous')),
  constraint loxdpsy_scores_mode_chk check (mode in ('balloons', 'fishing', 'lyre', 'kitchen', 'throw', 'rift', 'deflect', 'meteor', 'race'))
);

-- Existing installs: `create table if not exists` above is a no-op once the
-- table exists, so add the generated column explicitly. Postgres fills it for
-- every current row as part of the ADD COLUMN.
alter table public.loxdpsy_scores
  add column if not exists username_lower text generated always as (lower(username)) stored;

-- ---------------------------------------------------------------------------
-- 2b. Indexes
--
-- Query shapes the app actually issues (js/mg-supabase.js):
--   a) loxdpsy_top_scores(game, mode)   -> filter (game,mode), dedupe per
--      username by best score/time, then ORDER BY that + created_at, LIMIT n.
--   b) loxdpsy_submit_score             -> rate-limit COUNT(*) on
--      lower(username) + created_at > now()-1min, then the player upsert.
--   c) loxdpsy_player_stats             -> single lookup on username_lower.
--
-- These supersede the original three indexes (idx_loxdpsy_scores_high/_time/
-- _user): the *_high index could not serve the ORDER BY because created_at is
-- ASC after a DESC key while the RPC orders ASC first, and *_user keyed on
-- lower(username) rather than username_lower. Both were extra write cost.
-- Dropping them is safe: nothing references them by name.
-- ---------------------------------------------------------------------------
drop index if exists public.idx_loxdpsy_scores_high;
drop index if exists public.idx_loxdpsy_scores_time;
drop index if exists public.idx_loxdpsy_scores_user;

-- Best-score boards (paimon / skirk / asta). Partial so the nitrous race rows
-- never bloat this index, and it matches `-score` + `created_at asc`.
create index if not exists idx_loxdpsy_scores_best
  on public.loxdpsy_scores (game, mode, score desc, created_at asc, username_lower)
  where time_ms is null;

-- Race boards (nitrous/race) rank on lowest time. INCLUDE keeps the leaderboard
-- RPC's output columns in the index so it can run index-only.
create index if not exists idx_loxdpsy_scores_race
  on public.loxdpsy_scores (game, mode, time_ms asc, created_at asc, username_lower)
  include (score, combo, meta)
  where time_ms is not null;

-- Rate limiter in loxdpsy_submit_score: count recent rows per normalised name.
-- Column order matches `where lower(username) = ? and created_at > ?`.
create index if not exists idx_loxdpsy_scores_rate
  on public.loxdpsy_scores (username_lower, created_at desc);

-- "Everything this player ever posted", newest first (profile / history views).
create index if not exists idx_loxdpsy_scores_player_recent
  on public.loxdpsy_scores (player_id, created_at desc)
  where player_id is not null;

-- Score-range validation / dashboards without dragging meta along.
create index if not exists idx_loxdpsy_scores_game_created
  on public.loxdpsy_scores (game, created_at desc);

-- Player directory: the UNIQUE(username_lower) constraint already gives an
-- equality index, this adds the ordering the "most active" listing needs.
create index if not exists idx_loxdpsy_players_seen
  on public.loxdpsy_players (last_seen_at desc);

create index if not exists idx_loxdpsy_players_page
  on public.loxdpsy_players (favorite_page, total_score desc)
  where games_played > 0;

-- 3. Strict Row Level Security: public read, validated writes via RPC only
alter table public.loxdpsy_players enable row level security;
alter table public.loxdpsy_scores enable row level security;

drop policy if exists "loxdpsy_players_public_read" on public.loxdpsy_players;
create policy "loxdpsy_players_public_read"
  on public.loxdpsy_players for select
  to anon, authenticated
  using (true);

drop policy if exists "loxdpsy_scores_public_read" on public.loxdpsy_scores;
create policy "loxdpsy_scores_public_read"
  on public.loxdpsy_scores for select
  to anon, authenticated
  using (true);

-- 4. Atomic score submission RPC (sanitizes username, bounds score/time/pairs, rate-limits bursts)
-- Security note: Parameterized SQL prevents SQL injection; RLS blocks direct client INSERT/UPDATE/DELETE.
-- Per-game sanity caps below narrow client-side score spoofing further.
create or replace function public.loxdpsy_submit_score(
  p_username text,
  p_game text,
  p_mode text,
  p_score integer default 0,
  p_time_ms integer default null,
  p_combo integer default 0,
  p_meta jsonb default '{}'::jsonb
)
returns table (
  id bigint,
  username text,
  game text,
  mode text,
  score integer,
  time_ms integer,
  combo integer,
  meta jsonb,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_pid uuid;
  v_page text;
  v_recent int;
  v_meta jsonb;
  v_max_score int;
begin
  v_name := pg_catalog.regexp_replace(pg_catalog.btrim(coalesce(p_username, '')), '\s+', ' ', 'g');
  if pg_catalog.char_length(v_name) < 2 or pg_catalog.char_length(v_name) > 16 then
    raise exception 'Username must be 2-16 characters';
  end if;
  if v_name !~ '^[A-Za-z0-9_.\- ]+$' then
    raise exception 'Username may only contain letters, numbers, spaces, _, ., -';
  end if;

  -- Enforce exact valid (game, mode) pairings
  if not (
    (p_game = 'paimon'  and p_mode in ('balloons', 'fishing', 'lyre', 'kitchen')) or
    (p_game = 'skirk'   and p_mode in ('throw', 'rift')) or
    (p_game = 'asta'    and p_mode in ('deflect', 'meteor')) or
    (p_game = 'nitrous' and p_mode = 'race')
  ) then
    raise exception 'Invalid game/mode pair';
  end if;

  -- Realistic per-game upper score ceilings & minimum 3-lap Porsche finish time (3 x 1,150m)
  v_max_score := case p_game
    when 'paimon'  then 25000
    when 'skirk'   then 45000
    when 'asta'    then 150000
    when 'nitrous' then 2500
    else 25000
  end;

  if p_game = 'nitrous' and p_mode = 'race' then
    if p_time_ms is null or p_time_ms < 28000 or p_time_ms > 1800000 then
      raise exception 'Invalid 3-lap race finish time';
    end if;
  elsif p_time_ms is not null then
    raise exception 'time_ms is only accepted for nitrous/race';
  end if;

  if coalesce(p_score, 0) < 0 or coalesce(p_score, 0) > v_max_score then
    raise exception 'Score out of bounds for this game';
  end if;
  if coalesce(p_combo, 0) < 0 or coalesce(p_combo, 0) > 600 then
    raise exception 'Combo out of bounds';
  end if;

  -- Burst anti-spam guard: max 6 submissions per username per minute
  -- Indexed by idx_loxdpsy_scores_rate (username_lower, created_at desc).
  select count(*) into v_recent
  from public.loxdpsy_scores s
  where s.username_lower = pg_catalog.lower(v_name)
    and s.created_at > pg_catalog.now() - interval '1 minute';
  if v_recent >= 6 then
    raise exception 'Too many submissions; wait a moment and try again';
  end if;

  v_page := case p_game
    when 'paimon' then 'genshin'
    when 'skirk' then 'skirk'
    when 'asta' then 'asta'
    when 'nitrous' then 'dontoliver'
    else 'genshin'
  end;

  v_meta := case
    when p_meta is null or pg_catalog.jsonb_typeof(p_meta) <> 'object' or pg_catalog.pg_column_size(p_meta) > 512
      then '{}'::jsonb
    else p_meta
  end;

  insert into public.loxdpsy_players (username, favorite_page, games_played, total_score, last_seen_at)
  values (v_name, v_page, 1, greatest(0, coalesce(p_score, 0)), pg_catalog.now())
  on conflict (username_lower) do update
    set username = excluded.username,
        favorite_page = excluded.favorite_page,
        games_played = public.loxdpsy_players.games_played + 1,
        total_score = public.loxdpsy_players.total_score + greatest(0, coalesce(p_score, 0)),
        last_seen_at = pg_catalog.now()
  returning public.loxdpsy_players.id into v_pid;

  return query
  insert into public.loxdpsy_scores (player_id, username, game, mode, score, time_ms, combo, meta)
  values (
    v_pid,
    v_name,
    p_game,
    p_mode,
    greatest(0, coalesce(p_score, 0)),
    p_time_ms,
    greatest(0, coalesce(p_combo, 0)),
    v_meta
  )
  returning
    loxdpsy_scores.id,
    loxdpsy_scores.username,
    loxdpsy_scores.game,
    loxdpsy_scores.mode,
    loxdpsy_scores.score,
    loxdpsy_scores.time_ms,
    loxdpsy_scores.combo,
    loxdpsy_scores.meta,
    loxdpsy_scores.created_at;
end;
$$;

-- 5. Global Top-N leaderboard RPC (deduplicated to 1 best run per player!)
--
-- Rewritten for the index above: DISTINCT ON (lower(username)) is a single
-- ordered index walk, where the old version materialised the whole board and
-- ran two window functions over it. Same output columns and same ordering
-- semantics: race boards sort by fastest time, every other board by score.
-- Ties break on created_at (earlier attempt first), then username for a stable
-- order so the rank column never jitters between refreshes.
create or replace function public.loxdpsy_top_scores(
  p_game text,
  p_mode text,
  p_limit integer default 10
)
returns table (
  rank_num bigint,
  username text,
  score integer,
  time_ms integer,
  combo integer,
  meta jsonb,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  with is_race as (
    select (p_game = 'nitrous' and p_mode = 'race') as flag
  ),
  best as (
    select distinct on (s.username_lower)
      s.username,
      s.score,
      s.time_ms,
      s.combo,
      s.meta,
      s.created_at
    from public.loxdpsy_scores s
    cross join is_race r
    where s.game = p_game
      and s.mode = p_mode
      and (not r.flag or s.time_ms is not null)
    order by
      s.username_lower,
      case when r.flag then coalesce(s.time_ms, 999999999) else -s.score end asc,
      s.created_at asc
  )
  select
    pg_catalog.row_number() over (
      order by
        case when (select flag from is_race) then coalesce(b.time_ms, 999999999) else -b.score end asc,
        b.created_at asc,
        b.username_lower asc
    ) as rank_num,
    b.username,
    b.score,
    b.time_ms,
    b.combo,
    b.meta,
    b.created_at
  from best b
  order by rank_num asc
  limit pg_catalog.greatest(1, pg_catalog.least(coalesce(p_limit, 10), 25));
$$;

-- 6. Player stats lookup RPC
create or replace function public.loxdpsy_player_stats(p_username text)
returns table (
  username text,
  favorite_page text,
  games_played integer,
  total_score bigint,
  last_seen_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.username, p.favorite_page, p.games_played, p.total_score, p.last_seen_at
  from public.loxdpsy_players p
  where p.username_lower = pg_catalog.lower(pg_catalog.btrim(coalesce(p_username, '')))
  limit 1;
$$;

grant usage on schema public to anon, authenticated;
grant select on public.loxdpsy_players, public.loxdpsy_scores to anon, authenticated;
grant execute on function public.loxdpsy_submit_score(text, text, text, integer, integer, integer, jsonb) to anon, authenticated;
grant execute on function public.loxdpsy_top_scores(text, text, integer) to anon, authenticated;
grant execute on function public.loxdpsy_player_stats(text) to anon, authenticated;
