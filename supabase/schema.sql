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
  created_at timestamptz not null default now(),
  constraint loxdpsy_scores_username_len check (char_length(username) between 2 and 16),
  constraint loxdpsy_scores_username_fmt check (username ~ '^[A-Za-z0-9_.\- ]+$'),
  constraint loxdpsy_scores_game_chk check (game in ('paimon', 'skirk', 'asta', 'nitrous')),
  constraint loxdpsy_scores_mode_chk check (mode in ('balloons', 'fishing', 'lyre', 'kitchen', 'throw', 'rift', 'deflect', 'meteor', 'race'))
);

create index if not exists idx_loxdpsy_scores_high
  on public.loxdpsy_scores (game, mode, score desc, created_at asc);

create index if not exists idx_loxdpsy_scores_time
  on public.loxdpsy_scores (game, mode, time_ms asc, created_at asc)
  where time_ms is not null;

create index if not exists idx_loxdpsy_scores_user
  on public.loxdpsy_scores (lower(username), created_at desc);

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

-- 4. Atomic score submission RPC (sanitizes username, bounds score/time, rate-limits bursts)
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
set search_path = public
as $$
declare
  v_name text;
  v_pid uuid;
  v_page text;
  v_recent int;
  v_meta jsonb;
begin
  v_name := regexp_replace(btrim(coalesce(p_username, '')), '\s+', ' ', 'g');
  if char_length(v_name) < 2 or char_length(v_name) > 16 then
    raise exception 'Username must be 2-16 characters';
  end if;
  if v_name !~ '^[A-Za-z0-9_.\- ]+$' then
    raise exception 'Username may only contain letters, numbers, spaces, _, ., -';
  end if;
  if p_game not in ('paimon', 'skirk', 'asta', 'nitrous') then
    raise exception 'Invalid game key';
  end if;
  if p_mode not in ('balloons', 'fishing', 'lyre', 'kitchen', 'throw', 'rift', 'deflect', 'meteor', 'race') then
    raise exception 'Invalid mode key';
  end if;
  if p_game = 'nitrous' and p_mode = 'race' and (p_time_ms is null or p_time_ms < 12000 or p_time_ms > 3600000) then
    raise exception 'Invalid race finish time';
  end if;
  if coalesce(p_score, 0) < 0 or coalesce(p_score, 0) > 5000000 then
    raise exception 'Invalid score range';
  end if;

  -- Burst anti-spam guard: max 12 submissions per username per minute
  select count(*) into v_recent
  from public.loxdpsy_scores s
  where lower(s.username) = lower(v_name)
    and s.created_at > now() - interval '1 minute';
  if v_recent >= 12 then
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
    when p_meta is null or pg_column_size(p_meta) > 1024 then '{}'::jsonb
    else p_meta
  end;

  insert into public.loxdpsy_players (username, favorite_page, games_played, total_score, last_seen_at)
  values (v_name, v_page, 1, greatest(0, coalesce(p_score, 0)), now())
  on conflict (username_lower) do update
    set username = excluded.username,
        favorite_page = excluded.favorite_page,
        games_played = public.loxdpsy_players.games_played + 1,
        total_score = public.loxdpsy_players.total_score + greatest(0, coalesce(p_score, 0)),
        last_seen_at = now()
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
set search_path = public
as $$
  with ranked as (
    select
      s.username,
      s.score,
      s.time_ms,
      s.combo,
      s.meta,
      s.created_at,
      row_number() over (
        partition by lower(s.username)
        order by
          case when p_game = 'nitrous' and p_mode = 'race' then coalesce(s.time_ms, 999999999) else -s.score end asc,
          s.created_at asc
      ) as user_rn
    from public.loxdpsy_scores s
    where s.game = p_game
      and s.mode = p_mode
      and (not (p_game = 'nitrous' and p_mode = 'race') or s.time_ms is not null)
  )
  select
    row_number() over (
      order by
        case when p_game = 'nitrous' and p_mode = 'race' then coalesce(r.time_ms, 999999999) else -r.score end asc,
        r.created_at asc
    ) as rank_num,
    r.username,
    r.score,
    r.time_ms,
    r.combo,
    r.meta,
    r.created_at
  from ranked r
  where r.user_rn = 1
  order by rank_num asc
  limit greatest(1, least(coalesce(p_limit, 10), 25));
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
set search_path = public
as $$
  select p.username, p.favorite_page, p.games_played, p.total_score, p.last_seen_at
  from public.loxdpsy_players p
  where p.username_lower = lower(btrim(coalesce(p_username, '')))
  limit 1;
$$;

grant usage on schema public to anon, authenticated;
grant select on public.loxdpsy_players, public.loxdpsy_scores to anon, authenticated;
grant execute on function public.loxdpsy_submit_score(text, text, text, integer, integer, integer, jsonb) to anon, authenticated;
grant execute on function public.loxdpsy_top_scores(text, text, integer) to anon, authenticated;
grant execute on function public.loxdpsy_player_stats(text) to anon, authenticated;
