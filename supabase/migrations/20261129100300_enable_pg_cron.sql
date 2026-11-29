-- Day 20: enable pg_cron where the server offers it, then schedule the
-- retention purge. SQL from Supabase's docs (Cron → Install, read 2026-11-29
-- through the Supabase docs search):
--   create extension pg_cron with schema pg_catalog;
--   grant usage on schema cron to postgres;
--   grant all privileges on all tables in schema cron to postgres;
-- Servers without pg_cron (the local test cluster) only get a notice; there
-- schedule_retention_purge() keeps refusing with instructions.

do $$
begin
  if exists (select 1 from pg_catalog.pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron with schema pg_catalog;
    grant usage on schema cron to postgres;
    grant all privileges on all tables in schema cron to postgres;
    perform public.schedule_retention_purge();
  else
    raise notice 'pg_cron is not available on this server; the retention purge is not scheduled.';
  end if;
end;
$$;
