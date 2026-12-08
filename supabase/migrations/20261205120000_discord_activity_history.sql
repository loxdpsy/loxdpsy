-- Public Discord Rich Presence archive for the site's published profile.
-- This records only activities already shared through Lanyard (games, music,
-- streaming, watching, and competing). It is not an account or visitor log.
-- Apply only to the Supabase project intentionally configured for the website.

create table if not exists public.loxdpsy_discord_activity_history (
  id bigint generated always as identity primary key,
  profile_id text not null default '760881589944057866'
    check (profile_id = '760881589944057866'),
  activity_key text not null check (length(activity_key) = 32),
  activity_kind text not null check (activity_kind in ('spotify', 'music', 'game', 'activity')),
  activity_type smallint not null check (activity_type in (0, 1, 2, 3, 5)),
  activity_name text not null check (length(activity_name) between 1 and 80),
  title text not null check (length(title) between 1 and 180),
  subtitle text not null default '' check (length(subtitle) <= 240),
  application_id text,
  started_at timestamptz not null,
  ended_at timestamptz,
  last_seen_at timestamptz not null,
  created_at timestamptz not null default pg_catalog.now(),
  check (ended_at is null or ended_at >= started_at)
);

create unique index if not exists loxdpsy_discord_activity_one_active
  on public.loxdpsy_discord_activity_history (profile_id, activity_key)
  where ended_at is null;

create index if not exists loxdpsy_discord_activity_recent
  on public.loxdpsy_discord_activity_history (profile_id, started_at desc, id desc);

create table if not exists public.loxdpsy_discord_activity_sync_state (
  profile_id text primary key check (profile_id = '760881589944057866'),
  last_observed_at timestamptz not null default '-infinity'::timestamptz
);

alter table public.loxdpsy_discord_activity_history enable row level security;
alter table public.loxdpsy_discord_activity_sync_state enable row level security;
revoke all on table public.loxdpsy_discord_activity_history from public, anon, authenticated;
revoke all on table public.loxdpsy_discord_activity_sync_state from public, anon, authenticated;

create or replace function public.loxdpsy_discord_activity_history_read()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_profile_id constant text := '760881589944057866';
  v_entries jsonb;
begin
  -- A browser heartbeat is sent every two minutes while live presence is available.
  -- Close sessions left open by a tab/browser disappearing without a final update.
  update public.loxdpsy_discord_activity_history as history
  set ended_at = greatest(history.started_at, history.last_seen_at)
  where history.profile_id = v_profile_id
    and history.ended_at is null
    and history.last_seen_at < (pg_catalog.statement_timestamp() - interval '15 minutes');

  delete from public.loxdpsy_discord_activity_history as history
  where history.profile_id = v_profile_id
    and history.ended_at is not null
    and history.ended_at < (pg_catalog.statement_timestamp() - interval '365 days');

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'id', recent.id::text,
        'activity_kind', recent.activity_kind,
        'activity_type', recent.activity_type,
        'activity_name', recent.activity_name,
        'title', recent.title,
        'subtitle', recent.subtitle,
        'started_at', recent.started_at,
        'ended_at', recent.ended_at,
        'is_active', recent.ended_at is null
      ) order by (recent.ended_at is null) desc, recent.started_at desc, recent.id desc
    ),
    '[]'::jsonb
  )
  into v_entries
  from (
    select history.id, history.activity_kind, history.activity_type,
           history.activity_name, history.title, history.subtitle,
           history.started_at, history.ended_at
    from public.loxdpsy_discord_activity_history as history
    where history.profile_id = v_profile_id
    order by (history.ended_at is null) desc, history.started_at desc, history.id desc
    limit 30
  ) as recent;

  return pg_catalog.jsonb_build_object(
    'entries', coalesce(v_entries, '[]'::jsonb),
    'retention_days', 365
  );
end;
$function$;

create or replace function public.loxdpsy_discord_activity_history_sync(
  p_activities jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_profile_id constant text := '760881589944057866';
  v_observed_at timestamptz;
  v_observed_now timestamptz;
  v_last_observed_at timestamptz;
  v_activity jsonb;
  v_kind text;
  v_type_text text;
  v_type_value smallint;
  v_activity_name text;
  v_title text;
  v_subtitle text;
  v_application_id text;
  v_external_id text;
  v_identity_text text;
  v_activity_key text;
  v_started_at timestamptz;
  v_seen_keys text[] := array[]::text[];
  v_previous_session record;
  v_reopened boolean;
  v_history_response jsonb;
begin
  if p_activities is null or pg_catalog.jsonb_typeof(p_activities) <> 'array' then
    raise exception using errcode = '22023', message = 'Activities must be a JSON array';
  end if;
  if pg_catalog.jsonb_array_length(p_activities) > 10 then
    raise exception using errcode = '22023', message = 'Too many activities';
  end if;
  if pg_catalog.pg_column_size(p_activities) > 32768 then
    raise exception using errcode = '22023', message = 'Activity snapshot is too large';
  end if;
  insert into public.loxdpsy_discord_activity_sync_state (profile_id, last_observed_at)
  values (v_profile_id, '-infinity'::timestamptz)
  on conflict (profile_id) do nothing;

  -- Serialize snapshots and assign monotonic observation times on the server.
  select state.last_observed_at
  into v_last_observed_at
  from public.loxdpsy_discord_activity_sync_state as state
  where state.profile_id = v_profile_id
  for update;

  -- Use server time rather than trusting the anonymous browser's clock.
  v_observed_now := pg_catalog.clock_timestamp();
  v_observed_at := greatest(v_observed_now, v_last_observed_at + interval '1 microsecond');
  update public.loxdpsy_discord_activity_sync_state as state
  set last_observed_at = v_observed_at
  where state.profile_id = v_profile_id;

  for v_activity in
    select value from pg_catalog.jsonb_array_elements(p_activities) as submitted(value)
  loop
    if pg_catalog.jsonb_typeof(v_activity) <> 'object' then
      continue;
    end if;

    v_kind := pg_catalog.lower(pg_catalog.btrim(coalesce(v_activity ->> 'activity_kind', '')));
    if v_kind not in ('spotify', 'music', 'game', 'activity') then
      continue;
    end if;

    v_type_text := v_activity ->> 'activity_type';
    if v_type_text is null or v_type_text !~ '^(0|1|2|3|5)$' then
      continue;
    end if;
    v_type_value := v_type_text::smallint;
    if ((v_kind in ('spotify', 'music') and v_type_value <> 2)
        or (v_kind = 'game' and v_type_value <> 0)
        or (v_kind = 'activity' and v_type_value not in (1, 3, 5))) then
      continue;
    end if;

    v_title := pg_catalog.left(
      pg_catalog.regexp_replace(
        pg_catalog.regexp_replace(pg_catalog.btrim(coalesce(v_activity ->> 'title', '')), '[[:cntrl:]]+', ' ', 'g'),
        '[[:space:]]+', ' ', 'g'
      ),
      180
    );
    if v_title = '' then
      continue;
    end if;

    v_subtitle := pg_catalog.left(
      pg_catalog.regexp_replace(
        pg_catalog.regexp_replace(pg_catalog.btrim(coalesce(v_activity ->> 'subtitle', '')), '[[:cntrl:]]+', ' ', 'g'),
        '[[:space:]]+', ' ', 'g'
      ),
      240
    );
    v_activity_name := pg_catalog.left(
      pg_catalog.regexp_replace(
        pg_catalog.regexp_replace(pg_catalog.btrim(coalesce(v_activity ->> 'activity_name', '')), '[[:cntrl:]]+', ' ', 'g'),
        '[[:space:]]+', ' ', 'g'
      ),
      80
    );
    if v_activity_name = '' then
      v_activity_name := case v_kind
        when 'spotify' then 'Spotify'
        when 'music' then 'Music'
        when 'game' then 'Game'
        else 'Discord activity'
      end;
    end if;

    v_application_id := nullif(pg_catalog.left(pg_catalog.btrim(coalesce(v_activity ->> 'application_id', '')), 24), '');
    if v_application_id is not null and v_application_id !~ '^[0-9]{1,24}$' then
      v_application_id := null;
    end if;
    v_external_id := pg_catalog.left(
      pg_catalog.regexp_replace(
        pg_catalog.regexp_replace(pg_catalog.btrim(coalesce(v_activity ->> 'external_id', '')), '[[:cntrl:]]+', ' ', 'g'),
        '[[:space:]]+', ' ', 'g'
      ),
      120
    );

    if v_kind = 'game' then
      v_identity_text := coalesce(nullif(v_application_id, ''), nullif(v_external_id, ''), v_activity_name);
    elsif v_kind = 'spotify' then
      v_identity_text := coalesce(nullif(v_external_id, ''), v_title || pg_catalog.chr(31) || v_subtitle);
    else
      v_identity_text := coalesce(
        nullif(v_external_id, ''),
        coalesce(v_application_id, '') || pg_catalog.chr(31) || v_activity_name || pg_catalog.chr(31) || v_title || pg_catalog.chr(31) || v_subtitle
      );
    end if;
    v_activity_key := pg_catalog.md5(
      v_profile_id || pg_catalog.chr(31) || v_kind || pg_catalog.chr(31) || v_type_value::text || pg_catalog.chr(31) || v_identity_text
    );

    if v_activity_key = any(v_seen_keys) then
      continue;
    end if;
    v_seen_keys := pg_catalog.array_append(v_seen_keys, v_activity_key);

    v_started_at := v_observed_at;
    if nullif(pg_catalog.btrim(coalesce(v_activity ->> 'started_at', '')), '') is not null then
      begin
        v_started_at := (v_activity ->> 'started_at')::timestamptz;
      exception when others then
        v_started_at := v_observed_at;
      end;
    end if;
    if v_started_at < (v_observed_now - interval '365 days')
       or v_started_at > (v_observed_at + interval '1 minute') then
      v_started_at := v_observed_at;
    end if;

    -- If a browser heartbeat expired an activity that Discord still reports with
    -- its original start timestamp, reopen that same session instead of duplicating it.
    v_reopened := false;
    select history.id, history.started_at, history.ended_at
    into v_previous_session
    from public.loxdpsy_discord_activity_history as history
    where history.profile_id = v_profile_id
      and history.activity_key = v_activity_key
      and history.ended_at is not null
    order by history.id desc
    limit 1
    for update;

    if found then
      if v_previous_session.ended_at is not null
         and v_started_at <= v_previous_session.ended_at
         and v_started_at >= v_previous_session.started_at then
        update public.loxdpsy_discord_activity_history as history
        set activity_kind = v_kind,
            activity_type = v_type_value,
            activity_name = v_activity_name,
            title = v_title,
            subtitle = v_subtitle,
            application_id = v_application_id,
            ended_at = null,
            last_seen_at = v_observed_at
        where history.id = v_previous_session.id;
        v_reopened := true;
      end if;
    end if;

    if not v_reopened then
      insert into public.loxdpsy_discord_activity_history as current_session (
        profile_id, activity_key, activity_kind, activity_type,
        activity_name, title, subtitle, application_id,
        started_at, ended_at, last_seen_at
      )
      values (
        v_profile_id, v_activity_key, v_kind, v_type_value,
        v_activity_name, v_title, v_subtitle, v_application_id,
        v_started_at, null, v_observed_at
      )
      on conflict (profile_id, activity_key) where ended_at is null
      do update set
        activity_kind = excluded.activity_kind,
        activity_type = excluded.activity_type,
        activity_name = excluded.activity_name,
        title = excluded.title,
        subtitle = excluded.subtitle,
        application_id = excluded.application_id,
        started_at = least(current_session.started_at, excluded.started_at),
        last_seen_at = greatest(current_session.last_seen_at, excluded.last_seen_at);
    end if;
  end loop;

  -- The submitted activities are a full Lanyard snapshot. Any previously active
  -- item missing from it has ended; empty arrays close all current sessions.
  update public.loxdpsy_discord_activity_history as history
  set ended_at = greatest(history.started_at, v_observed_at),
      last_seen_at = greatest(history.last_seen_at, v_observed_at)
  where history.profile_id = v_profile_id
    and history.ended_at is null
    and not (history.activity_key = any(v_seen_keys));

  v_history_response := public.loxdpsy_discord_activity_history_read();
  return pg_catalog.jsonb_build_object(
    'accepted', true,
    'entries', v_history_response -> 'entries',
    'retention_days', 365
  );
end;
$function$;

revoke all on function public.loxdpsy_discord_activity_history_read() from public, anon, authenticated;
revoke all on function public.loxdpsy_discord_activity_history_sync(jsonb) from public, anon, authenticated;
grant execute on function public.loxdpsy_discord_activity_history_read() to anon, authenticated;
grant execute on function public.loxdpsy_discord_activity_history_sync(jsonb) to anon, authenticated;

comment on table public.loxdpsy_discord_activity_history is
  'Public Lanyard Discord game, music, and Rich Presence sessions; 365-day rolling retention; no visitor identifiers.';
comment on function public.loxdpsy_discord_activity_history_read() is
  'Returns the 30 most recent published Discord activity sessions and expires stale active sessions.';
comment on function public.loxdpsy_discord_activity_history_sync(jsonb) is
  'Synchronizes the fixed public Discord profile activity snapshot and returns its recent session history.';
