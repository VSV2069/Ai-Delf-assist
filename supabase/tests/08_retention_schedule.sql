-- Retention purge scheduling: operator-only, and honest when pg_cron is missing.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(4);

select has_function('public', 'schedule_retention_purge', array[]::text[], 'the scheduling function exists');
select ok(
  not has_function_privilege('anon', 'public.schedule_retention_purge()', 'execute')
    and not has_function_privilege('authenticated', 'public.schedule_retention_purge()', 'execute'),
  'learners and visitors cannot schedule jobs'
);
select ok(
  has_function_privilege('service_role', 'public.schedule_retention_purge()', 'execute'),
  'the service role can schedule the purge'
);

-- The local test cluster has no pg_cron: the function must say so, not pretend.
select throws_like(
  'select public.schedule_retention_purge()',
  'pg_cron is not enabled%',
  'without pg_cron the function refuses with instructions'
);

select * from finish();
rollback;
