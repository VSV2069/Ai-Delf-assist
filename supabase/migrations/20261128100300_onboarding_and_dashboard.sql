-- ─────────────────────────────────────────────────────────────────────────────
-- Day 5: onboarding, learning-data deletion and weekly dashboard statistics.
-- All functions are SECURITY INVOKER: they run under the caller's RLS and
-- only ever touch rows owned by auth.uid().
-- ─────────────────────────────────────────────────────────────────────────────

-- ── Onboarding / learning profile ─────────────────────────────────────────
-- Atomically saves the learning profile: levels on the profile, conversation
-- style on the preferences, and a new active learning goal (the previous one
-- is deactivated). Also used to edit the profile later from Settings.
create or replace function public.complete_onboarding(
  p_current_level public.cefr_level,
  p_target_level public.cefr_level,
  p_objective public.learning_objective,
  p_intensity public.learning_intensity,
  p_main_difficulty public.main_difficulty,
  p_conversation_style public.conversation_style,
  p_weekly_minutes_goal smallint,
  p_target_exam_date date default null
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if p_current_level is null or p_target_level is null then
    raise exception 'levels are required' using errcode = '22023';
  end if;
  if p_target_level < p_current_level then
    raise exception 'target level cannot be below the current level' using errcode = '22023';
  end if;
  if p_target_exam_date is not null and p_target_exam_date < current_date - 1 then
    raise exception 'target exam date is in the past' using errcode = '22023';
  end if;

  update public.profiles
  set current_level = p_current_level,
      target_level = p_target_level,
      onboarding_completed_at = coalesce(onboarding_completed_at, now())
  where id = v_uid;
  if not found then
    raise exception 'profile not found' using errcode = 'P0002';
  end if;

  update public.user_preferences
  set conversation_style = p_conversation_style
  where user_id = v_uid;

  update public.learning_goals
  set is_active = false
  where user_id = v_uid and is_active;

  insert into public.learning_goals (
    user_id, objective, intensity, main_difficulty, target_level, target_exam_date, weekly_minutes_goal
  )
  values (
    v_uid, p_objective, p_intensity, p_main_difficulty, p_target_level, p_target_exam_date, p_weekly_minutes_goal
  );
end;
$$;

revoke execute on function public.complete_onboarding(
  public.cefr_level, public.cefr_level, public.learning_objective, public.learning_intensity,
  public.main_difficulty, public.conversation_style, smallint, date
) from public, anon;
grant execute on function public.complete_onboarding(
  public.cefr_level, public.cefr_level, public.learning_objective, public.learning_intensity,
  public.main_difficulty, public.conversation_style, smallint, date
) to authenticated, service_role;

-- ── Delete my learning data (keeps the account and learning profile) ──────
-- Removes sessions (cascading to conversations, transcripts, analytics,
-- reports, detected mistakes and exam attempts), vocabulary progress and the
-- learner's own vocabulary items. Returns the number of sessions deleted.
create or replace function public.delete_my_learning_data()
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_sessions integer;
begin
  if v_uid is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  delete from public.learning_sessions where user_id = v_uid;
  get diagnostics v_sessions = row_count;

  delete from public.vocabulary_progress where user_id = v_uid;
  delete from public.vocabulary_items where created_by = v_uid;

  return v_sessions;
end;
$$;

revoke execute on function public.delete_my_learning_data() from public, anon;
grant execute on function public.delete_my_learning_data() to authenticated, service_role;

-- ── Dashboard statistics v2: adds this week's practice time ──────────────
-- The return type changes, so the function is dropped and recreated.
drop function if exists public.get_dashboard_stats();

create function public.get_dashboard_stats()
returns table (
  current_streak_days integer,
  completed_sessions integer,
  completed_lessons integer,
  completed_exams integer,
  total_session_seconds bigint,
  total_speaking_seconds bigint,
  last_session_at timestamptz,
  week_session_seconds bigint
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
    select (now() at time zone me.timezone)::date as d,
           date_trunc('week', now() at time zone me.timezone) as week_start
    from me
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
    (select max(finished_at) from done) as last_session_at,
    (
      select coalesce(sum(d.duration_seconds), 0)::bigint
      from done d cross join me
      where (d.finished_at at time zone me.timezone) >= (select week_start from today)
    ) as week_session_seconds
  from me;
$$;

revoke execute on function public.get_dashboard_stats() from public, anon;
grant execute on function public.get_dashboard_stats() to authenticated, service_role;
