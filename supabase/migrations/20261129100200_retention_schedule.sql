-- Day 20: schedule the retention purge (purge_expired_user_data) with pg_cron.
--
-- pg_cron needs to be enabled on the project first (it is preloaded on the
-- server; enabling it is a dashboard/SQL step we could not verify from the
-- build sandbox). This migration therefore never creates the extension: it
-- adds an idempotent scheduling function and calls it when pg_cron is
-- already enabled. Otherwise, after enabling pg_cron, run once:
--   select public.schedule_retention_purge();
-- Until then, learners' data_retention_days are not enforced
-- (docs/DEPLOYMENT.md, launch checklist).

create or replace function public.schedule_retention_purge()
returns text
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from pg_catalog.pg_extension where extname = 'pg_cron') then
    raise exception 'pg_cron is not enabled: enable the extension, then run select public.schedule_retention_purge();'
      using errcode = 'feature_not_supported';
  end if;
  -- Dynamic SQL: the cron schema exists only once pg_cron is enabled.
  if exists (
    select 1 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'cron' and c.relname = 'job'
  ) then
    execute $sql$
      select cron.unschedule(jobid) from cron.job where jobname = 'purge-expired-user-data'
    $sql$;
  end if;
  -- Daily at 03:17 UTC (off the hour to avoid the top-of-hour rush).
  execute $sql$
    select cron.schedule(
      'purge-expired-user-data',
      '17 3 * * *',
      'select public.purge_expired_user_data()'
    )
  $sql$;
  return 'scheduled: purge-expired-user-data (daily 03:17 UTC)';
end;
$$;

comment on function public.schedule_retention_purge() is
  'Schedules purge_expired_user_data() daily with pg_cron (idempotent). Operators only.';

revoke execute on function public.schedule_retention_purge() from public, anon, authenticated;
grant execute on function public.schedule_retention_purge() to service_role;

do $$
begin
  if exists (select 1 from pg_catalog.pg_extension where extname = 'pg_cron') then
    perform public.schedule_retention_purge();
  else
    raise notice 'pg_cron is not enabled; run select public.schedule_retention_purge(); after enabling it.';
  end if;
end;
$$;
