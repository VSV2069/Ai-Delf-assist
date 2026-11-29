-- Day 20 hardening (Supabase security advisor, lint 0029): consume_rate_limit
-- is a SECURITY DEFINER function that signed-in users can call over
-- /rest/v1/rpc. That is required (the server calls it with the learner's
-- session), but a direct caller could invent bucket names or 1-second windows
-- and add a row per call. Buckets are now limited to the ones the app uses
-- (src/server/rate-limit.ts; kept in sync by src/server/route-conventions.test.ts)
-- and windows to at least 60 seconds, so each learner's rows stay bounded and
-- the daily purge removes them.

create or replace function public.consume_rate_limit(
  p_bucket text,
  p_limit integer,
  p_window_seconds integer
)
returns table (allowed boolean, remaining integer, reset_at timestamptz)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_subject uuid := auth.uid();
  v_window timestamptz;
  v_count integer;
begin
  if v_subject is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if p_bucket is null or p_bucket <> all (array[
    'sessions:create',
    'realtime:client_secret',
    'evaluation',
    'exam:audio',
    'learn:audio',
    'learn:writing',
    'analysis:turn',
    'avatar:session',
    'sessions:messages'
  ]) then
    raise exception 'invalid bucket' using errcode = '22023';
  end if;
  if p_limit is null or p_limit < 1 or p_limit > 100000 then
    raise exception 'invalid limit' using errcode = '22023';
  end if;
  if p_window_seconds is null or p_window_seconds < 60 or p_window_seconds > 86400 then
    raise exception 'invalid window' using errcode = '22023';
  end if;

  v_window := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);

  insert into public.rate_limits as rl (bucket, subject, window_start, count)
  values (p_bucket, v_subject, v_window, 1)
  on conflict (bucket, subject, window_start)
  do update set count = rl.count + 1
  returning rl.count into v_count;

  -- Opportunistic cleanup of this caller's stale windows.
  delete from public.rate_limits
  where subject = v_subject and window_start < now() - interval '1 day';

  return query select
    v_count <= p_limit,
    greatest(p_limit - v_count, 0),
    v_window + make_interval(secs => p_window_seconds);
end;
$$;

revoke execute on function public.consume_rate_limit(text, integer, integer) from public, anon;
grant execute on function public.consume_rate_limit(text, integer, integer) to authenticated, service_role;
