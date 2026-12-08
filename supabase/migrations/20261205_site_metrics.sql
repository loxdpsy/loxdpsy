-- Privacy-light aggregate site metrics.
-- Apply only to the Supabase project intentionally configured for this website.
-- No row is created per visitor, session, page, or calculator input.

create table if not exists public.loxdpsy_site_metrics_daily (
  day date primary key,
  visits bigint not null default 0 check (visits >= 0),
  calculator_opens bigint not null default 0 check (calculator_opens >= 0),
  updated_at timestamptz not null default pg_catalog.now()
);

alter table public.loxdpsy_site_metrics_daily enable row level security;
revoke all on table public.loxdpsy_site_metrics_daily from anon, authenticated;

create or replace function public.loxdpsy_site_metrics(p_action text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  utc_day date := (pg_catalog.statement_timestamp() at time zone 'UTC')::date;
  visit_total bigint;
  calculator_total bigint;
  updated_through date;
begin
  if p_action is null or p_action not in ('read', 'visit', 'calculator') then
    raise exception using errcode = '22023', message = 'Unsupported site metrics action';
  end if;

  if p_action = 'visit' then
    insert into public.loxdpsy_site_metrics_daily as daily (day, visits, updated_at)
    values (utc_day, 1, pg_catalog.now())
    on conflict (day) do update
      set visits = daily.visits + 1,
          updated_at = pg_catalog.now();
  elsif p_action = 'calculator' then
    insert into public.loxdpsy_site_metrics_daily as daily (day, calculator_opens, updated_at)
    values (utc_day, 1, pg_catalog.now())
    on conflict (day) do update
      set calculator_opens = daily.calculator_opens + 1,
          updated_at = pg_catalog.now();
  end if;

  select
    coalesce(sum(metrics.visits), 0),
    coalesce(sum(metrics.calculator_opens), 0),
    max(metrics.day)
  into visit_total, calculator_total, updated_through
  from public.loxdpsy_site_metrics_daily as metrics;

  return pg_catalog.jsonb_build_object(
    'visits', visit_total,
    'calculator_opens', calculator_total,
    'updated_through', updated_through
  );
end;
$function$;

revoke all on function public.loxdpsy_site_metrics(text) from public, anon, authenticated;
grant execute on function public.loxdpsy_site_metrics(text) to anon, authenticated;

comment on table public.loxdpsy_site_metrics_daily is
  'UTC daily aggregate site visits and calculator opens; contains no visitor-level data.';
comment on function public.loxdpsy_site_metrics(text) is
  'Reads or increments privacy-light daily aggregate site metrics. Accepts only read, visit, calculator.';
