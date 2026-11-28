-- ─────────────────────────────────────────────────────────────────────────────
-- Day 5b: admin console.
--
-- • Admin = auth.users.raw_app_meta_data ->> 'role' = 'admin'. app_metadata can
--   only be changed with the secret key or SQL, never by a learner. It is read
--   fresh on every call, so revoking the role takes effect immediately.
-- • Admin reads go through SECURITY DEFINER functions that refuse non-admins.
--   They expose account metadata and aggregates only — never transcripts,
--   reports or detected mistakes.
-- • Every admin action (including opening a learner's record) is written to
--   admin_audit_log.
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select (u.raw_app_meta_data ->> 'role') = 'admin'
      from auth.users u
      where u.id = (select auth.uid())
    ),
    false
  )
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;

-- ── Audit log ──────────────────────────────────────────────────────────────
create type public.admin_action as enum (
  'user_viewed', 'user_blocked', 'user_unblocked', 'user_deleted',
  'material_published', 'material_unpublished'
);

create table public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action public.admin_action not null,
  -- No foreign key: the record must outlive a deleted account.
  target_user_id uuid,
  target_material_id uuid references public.learning_materials (id) on delete set null,
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  -- clock_timestamp(): the real time of each entry, even within one transaction.
  created_at timestamptz not null default clock_timestamp()
);
create index admin_audit_log_created_idx on public.admin_audit_log (created_at desc);
create index admin_audit_log_actor_idx on public.admin_audit_log (actor_id);
create index admin_audit_log_target_user_idx on public.admin_audit_log (target_user_id);
create index admin_audit_log_target_material_idx on public.admin_audit_log (target_material_id);

alter table public.admin_audit_log enable row level security;
revoke all on public.admin_audit_log from anon, authenticated;
grant select on public.admin_audit_log to authenticated;
grant all on public.admin_audit_log to service_role;

create policy "admin_audit_log: admins read" on public.admin_audit_log
  for select to authenticated
  using ((select public.is_admin()));

-- Records an action on behalf of the calling admin (actor = auth.uid()).
create or replace function public.admin_record_action(
  p_action public.admin_action,
  p_target_user_id uuid default null,
  p_target_material_id uuid default null,
  p_details jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  insert into public.admin_audit_log (actor_id, action, target_user_id, target_material_id, details)
  values ((select auth.uid()), p_action, p_target_user_id, p_target_material_id, coalesce(p_details, '{}'::jsonb));
end;
$$;

revoke execute on function public.admin_record_action(public.admin_action, uuid, uuid, jsonb) from public, anon;
grant execute on function public.admin_record_action(public.admin_action, uuid, uuid, jsonb) to authenticated, service_role;

-- ── Overview ───────────────────────────────────────────────────────────────
create or replace function public.admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today timestamptz := date_trunc('day', now());
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'total_users', (select count(*) from auth.users),
    'confirmed_users', (select count(*) from auth.users where email_confirmed_at is not null),
    'onboarded_users', (select count(*) from public.profiles where onboarding_completed_at is not null),
    'blocked_users', (select count(*) from auth.users where banned_until > now()),
    'signups_today', (select count(*) from auth.users where created_at >= v_today),
    'signups_7d', (select count(*) from auth.users where created_at >= now() - interval '7 days'),
    'signups_30d', (select count(*) from auth.users where created_at >= now() - interval '30 days'),
    'active_learners_7d', (
      select count(distinct user_id) from public.learning_sessions
      where created_at >= now() - interval '7 days'
    ),
    'sessions_7d', (
      select count(*) from public.learning_sessions where created_at >= now() - interval '7 days'
    ),
    'completed_sessions_total', (
      select count(*) from public.learning_sessions where status = 'completed'
    ),
    'exam_attempts_7d', (
      select count(*) from public.exam_attempts where created_at >= now() - interval '7 days'
    ),
    'daily_signups', (
      select jsonb_agg(jsonb_build_object('day', d.day::date, 'count', d.signups) order by d.day)
      from (
        select day, (
          select count(*) from auth.users u
          where u.created_at >= day and u.created_at < day + interval '1 day'
        ) as signups
        from generate_series(v_today - interval '13 days', v_today, interval '1 day') as day
      ) d
    )
  ) into v_result;

  return v_result;
end;
$$;

revoke execute on function public.admin_overview() from public, anon;
grant execute on function public.admin_overview() to authenticated, service_role;

-- ── User list ──────────────────────────────────────────────────────────────
create or replace function public.admin_list_users(
  p_search text default null,
  p_filter text default 'all',
  p_limit integer default 25,
  p_offset integer default 0
)
returns table (
  id uuid,
  email text,
  display_name text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  email_confirmed_at timestamptz,
  banned_until timestamptz,
  is_admin boolean,
  current_level public.cefr_level,
  target_level public.cefr_level,
  onboarding_completed_at timestamptz,
  session_count bigint,
  last_session_at timestamptz,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_pattern text;
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  if p_filter not in ('all', 'unconfirmed', 'onboarded', 'not_onboarded', 'blocked', 'admins') then
    raise exception 'invalid filter' using errcode = '22023';
  end if;
  if p_limit < 1 or p_limit > 100 or p_offset < 0 then
    raise exception 'invalid page' using errcode = '22023';
  end if;

  v_pattern := case
    when nullif(trim(p_search), '') is null then null
    else '%' || replace(replace(replace(trim(p_search), '\', '\\'), '%', '\%'), '_', '\_') || '%'
  end;

  return query
  select
    u.id,
    u.email::text,
    p.display_name,
    u.created_at,
    u.last_sign_in_at,
    u.email_confirmed_at,
    u.banned_until,
    coalesce((u.raw_app_meta_data ->> 'role') = 'admin', false),
    p.current_level,
    p.target_level,
    p.onboarding_completed_at,
    coalesce(s.session_count, 0),
    s.last_session_at,
    count(*) over ()
  from auth.users u
  left join public.profiles p on p.id = u.id
  left join lateral (
    select count(*) as session_count, max(ls.created_at) as last_session_at
    from public.learning_sessions ls
    where ls.user_id = u.id
  ) s on true
  where (v_pattern is null or u.email ilike v_pattern or p.display_name ilike v_pattern)
    and case p_filter
      when 'unconfirmed' then u.email_confirmed_at is null
      when 'onboarded' then p.onboarding_completed_at is not null
      when 'not_onboarded' then p.onboarding_completed_at is null
      when 'blocked' then u.banned_until > now()
      when 'admins' then (u.raw_app_meta_data ->> 'role') = 'admin'
      else true
    end
  order by u.created_at desc
  limit p_limit offset p_offset;
end;
$$;

revoke execute on function public.admin_list_users(text, text, integer, integer) from public, anon;
grant execute on function public.admin_list_users(text, text, integer, integer) to authenticated, service_role;

-- ── User detail (metadata only; logged) ───────────────────────────────────
create or replace function public.admin_get_user(p_user_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'account', jsonb_build_object(
      'id', u.id,
      'email', u.email,
      'created_at', u.created_at,
      'last_sign_in_at', u.last_sign_in_at,
      'email_confirmed_at', u.email_confirmed_at,
      'banned_until', u.banned_until,
      'is_admin', coalesce((u.raw_app_meta_data ->> 'role') = 'admin', false),
      'signup_plan', u.raw_user_meta_data ->> 'signup_plan'
    ),
    'profile', (
      select jsonb_build_object(
        'display_name', p.display_name,
        'current_level', p.current_level,
        'target_level', p.target_level,
        'timezone', p.timezone,
        'onboarding_completed_at', p.onboarding_completed_at
      )
      from public.profiles p where p.id = u.id
    ),
    'goal', (
      select jsonb_build_object(
        'objective', g.objective,
        'intensity', g.intensity,
        'main_difficulty', g.main_difficulty,
        'target_level', g.target_level,
        'target_exam_date', g.target_exam_date,
        'weekly_minutes_goal', g.weekly_minutes_goal
      )
      from public.learning_goals g where g.user_id = u.id and g.is_active
    ),
    'privacy', (
      select jsonb_build_object(
        'store_transcripts', pr.store_transcripts,
        'camera_analysis_enabled', pr.camera_analysis_enabled,
        'data_retention_days', pr.data_retention_days
      )
      from public.user_preferences pr where pr.user_id = u.id
    ),
    'sessions', coalesce((
      select jsonb_agg(row_to_json(x) order by x.created_at desc)
      from (
        select ls.id, ls.kind, ls.mode, ls.level, ls.status, ls.created_at, ls.duration_seconds,
               coalesce(m.title, ls.topic) as title
        from public.learning_sessions ls
        left join public.learning_materials m on m.id = ls.material_id
        where ls.user_id = u.id
        order by ls.created_at desc
        limit 20
      ) x
    ), '[]'::jsonb),
    'session_totals', (
      select jsonb_build_object(
        'total', count(*),
        'completed', count(*) filter (where status = 'completed'),
        'total_seconds', coalesce(sum(duration_seconds), 0)
      )
      from public.learning_sessions where user_id = u.id
    )
  )
  into v_result
  from auth.users u
  where u.id = p_user_id;

  if v_result is null then
    raise exception 'user not found' using errcode = 'P0002';
  end if;

  insert into public.admin_audit_log (actor_id, action, target_user_id)
  values ((select auth.uid()), 'user_viewed', p_user_id);

  return v_result;
end;
$$;

revoke execute on function public.admin_get_user(uuid) from public, anon;
grant execute on function public.admin_get_user(uuid) to authenticated, service_role;

-- ── Content ────────────────────────────────────────────────────────────────
create or replace function public.admin_list_materials()
returns table (
  id uuid,
  slug text,
  kind public.material_kind,
  level public.cefr_level,
  title text,
  is_published boolean,
  version integer,
  updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  return query
  select m.id, m.slug, m.kind, m.level, m.title, m.is_published, m.version, m.updated_at
  from public.learning_materials m
  order by m.level, m.kind, m.slug;
end;
$$;

revoke execute on function public.admin_list_materials() from public, anon;
grant execute on function public.admin_list_materials() to authenticated, service_role;

create or replace function public.admin_set_material_published(p_material_id uuid, p_published boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  update public.learning_materials set is_published = p_published where id = p_material_id;
  if not found then
    raise exception 'material not found' using errcode = 'P0002';
  end if;
  insert into public.admin_audit_log (actor_id, action, target_material_id)
  values (
    (select auth.uid()),
    case when p_published then 'material_published'::public.admin_action else 'material_unpublished'::public.admin_action end,
    p_material_id
  );
end;
$$;

revoke execute on function public.admin_set_material_published(uuid, boolean) from public, anon;
grant execute on function public.admin_set_material_published(uuid, boolean) to authenticated, service_role;

-- ── Audit listing (with actor/target emails) ──────────────────────────────
create or replace function public.admin_list_audit(p_limit integer default 50)
returns table (
  id uuid,
  created_at timestamptz,
  action public.admin_action,
  actor_email text,
  target_user_id uuid,
  target_email text,
  target_material_title text,
  details jsonb
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  if p_limit < 1 or p_limit > 200 then
    raise exception 'invalid limit' using errcode = '22023';
  end if;
  return query
  select a.id, a.created_at, a.action, actor.email::text, a.target_user_id, target.email::text, m.title, a.details
  from public.admin_audit_log a
  left join auth.users actor on actor.id = a.actor_id
  left join auth.users target on target.id = a.target_user_id
  left join public.learning_materials m on m.id = a.target_material_id
  order by a.created_at desc
  limit p_limit;
end;
$$;

revoke execute on function public.admin_list_audit(integer) from public, anon;
grant execute on function public.admin_list_audit(integer) to authenticated, service_role;
