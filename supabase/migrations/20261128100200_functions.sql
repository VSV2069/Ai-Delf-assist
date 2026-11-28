-- ─────────────────────────────────────────────────────────────────────────────
-- Functions: sign-up provisioning, rate limiting, dashboard statistics and
-- data retention. Security-definer functions pin search_path = '' and fully
-- qualify every object; EXECUTE is revoked from PUBLIC and granted narrowly.
-- ─────────────────────────────────────────────────────────────────────────────

-- PostgreSQL grants EXECUTE on new functions to PUBLIC by default.
revoke execute on function public.set_updated_at() from public;
revoke execute on function public.is_valid_timezone(text) from public;
grant execute on function public.is_valid_timezone(text) to authenticated, service_role;

-- ── Sign-up provisioning ───────────────────────────────────────────────────
-- Creates the profile and default preferences for every new auth user.
-- Optional user metadata: display_name (or full_name) and timezone.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := nullif(
    left(trim(coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'full_name', '')), 80),
    ''
  );
  v_timezone text := new.raw_user_meta_data ->> 'timezone';
begin
  insert into public.profiles (id, display_name, timezone)
  values (
    new.id,
    v_name,
    case when public.is_valid_timezone(v_timezone) then v_timezone else 'UTC' end
  );

  insert into public.user_preferences (user_id) values (new.id);

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Rate limiting ──────────────────────────────────────────────────────────
-- Fixed-window counter keyed by (bucket, auth.uid()). The subject is always the
-- caller, so nobody can spend another user's budget.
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
  if p_bucket is null or p_bucket !~ '^[a-z0-9_:.-]{1,64}$' then
    raise exception 'invalid bucket' using errcode = '22023';
  end if;
  if p_limit is null or p_limit < 1 or p_limit > 100000 then
    raise exception 'invalid limit' using errcode = '22023';
  end if;
  if p_window_seconds is null or p_window_seconds < 1 or p_window_seconds > 86400 then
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

-- ── Dashboard statistics ───────────────────────────────────────────────────
-- Security invoker: runs under the caller's RLS, and filters by auth.uid().
-- Streak = consecutive days (in the learner's time zone) with at least one
-- completed session, counting today or yesterday as still "alive".
create or replace function public.get_dashboard_stats()
returns table (
  current_streak_days integer,
  completed_sessions integer,
  completed_lessons integer,
  completed_exams integer,
  total_session_seconds bigint,
  total_speaking_seconds bigint,
  last_session_at timestamptz
)
language sql
stable
security invoker
set search_path = ''
as $$
  with me as (
    select p.id, p.timezone from public.profiles p where p.id = (select auth.uid())
  ),
  done as (
    select s.id, s.kind, s.duration_seconds, coalesce(s.ended_at, s.updated_at) as finished_at
    from public.learning_sessions s
    join me on s.user_id = me.id
    where s.status = 'completed'
  ),
  days as (
    select distinct (d.finished_at at time zone me.timezone)::date as day
    from done d cross join me
  ),
  islands as (
    select day, day + (row_number() over (order by day desc))::integer as grp from days
  ),
  latest as (
    select grp from islands order by day desc limit 1
  ),
  streak as (
    select count(*)::integer as n, max(day) as last_day
    from islands
    where grp = (select grp from latest)
  ),
  today as (
    select (now() at time zone me.timezone)::date as d from me
  )
  select
    case
      when (select last_day from streak) >= (select d from today) - 1 then (select n from streak)
      else 0
    end as current_streak_days,
    (select count(*)::integer from done) as completed_sessions,
    (select count(*)::integer from done where kind in ('lesson', 'practice', 'placement')) as completed_lessons,
    (select count(*)::integer from done where kind = 'exam') as completed_exams,
    (select coalesce(sum(duration_seconds), 0)::bigint from done) as total_session_seconds,
    (
      select coalesce(sum(a.student_speaking_ms), 0)::bigint / 1000
      from public.speech_analytics a
      join done on done.id = a.session_id
    ) as total_speaking_seconds,
    (select max(finished_at) from done) as last_session_at
  from me;
$$;

revoke execute on function public.get_dashboard_stats() from public, anon;
grant execute on function public.get_dashboard_stats() to authenticated, service_role;

-- ── Data retention ─────────────────────────────────────────────────────────
-- Deletes transcripts older than each learner's chosen retention period and
-- expired rate-limit windows. Intended for a scheduled job (pg_cron) run by
-- the service role. Returns the number of transcript rows deleted.
create or replace function public.purge_expired_user_data()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_deleted integer;
begin
  delete from public.conversation_messages m
  using public.user_preferences p
  where m.user_id = p.user_id
    and p.data_retention_days is not null
    and m.created_at < now() - make_interval(days => p.data_retention_days);
  get diagnostics v_deleted = row_count;

  delete from public.rate_limits where window_start < now() - interval '2 days';

  return v_deleted;
end;
$$;

revoke execute on function public.purge_expired_user_data() from public, anon, authenticated;
grant execute on function public.purge_expired_user_data() to service_role;
