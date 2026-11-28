-- Day 8 — classroom vertical slice.
--
-- One conversation per (session, exam stage). `stage_key` is null for lessons and
-- practice, so the unique index treats nulls as equal. `ensure_conversation()`
-- returns the existing conversation or creates it, safely under concurrency.

create unique index conversations_session_stage_unique
  on public.conversations (session_id, stage_key) nulls not distinct;

create function public.ensure_conversation(p_session_id uuid, p_stage_key text default null)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_id uuid;
begin
  if v_user is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  -- Same answer whether the session belongs to someone else or does not exist
  -- (RLS hides other learners' sessions). The composite foreign key is the backstop.
  if not exists (
    select 1 from public.learning_sessions s where s.id = p_session_id and s.user_id = v_user
  ) then
    raise exception 'session not found' using errcode = 'P0002';
  end if;

  insert into public.conversations (session_id, user_id, stage_key)
  values (p_session_id, v_user, p_stage_key)
  on conflict (session_id, stage_key) do nothing
  returning id into v_id;

  if v_id is null then
    select c.id into v_id
    from public.conversations c
    where c.session_id = p_session_id
      and c.stage_key is not distinct from p_stage_key
      and c.user_id = v_user;
  end if;

  if v_id is null then
    raise exception 'conversation not found' using errcode = 'P0002';
  end if;
  return v_id;
end;
$$;

comment on function public.ensure_conversation(uuid, text) is
  'Returns the learner''s conversation for a session/stage, creating it once.';

revoke execute on function public.ensure_conversation(uuid, text) from public, anon;
grant execute on function public.ensure_conversation(uuid, text) to authenticated, service_role;
