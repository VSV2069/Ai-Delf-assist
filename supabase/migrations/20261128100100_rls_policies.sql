-- ─────────────────────────────────────────────────────────────────────────────
-- Row Level Security & privileges
--
-- Principles
--   • RLS is enabled on every table in `public`; nothing is readable by `anon`.
--   • Privileges are granted explicitly (Supabase's default grants are revoked)
--     so a future table never becomes reachable by accident.
--   • Users only ever see their own rows ((select auth.uid()) evaluated once
--     per statement).
--   • AI-generated results (session_reports, grammar_errors, exam_evaluations)
--     are read/delete-only for users; the server writes them with the
--     service role so results cannot be forged from the client.
--   • Every new table added later MUST: enable RLS, revoke defaults, grant
--     explicitly, and add policies. supabase/tests/01_schema.sql enforces it.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── Enable RLS everywhere ──────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.learning_goals enable row level security;
alter table public.learning_materials enable row level security;
alter table public.learning_sessions enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_messages enable row level security;
alter table public.speech_analytics enable row level security;
alter table public.session_reports enable row level security;
alter table public.grammar_errors enable row level security;
alter table public.vocabulary_items enable row level security;
alter table public.vocabulary_progress enable row level security;
alter table public.exam_attempts enable row level security;
alter table public.exam_evaluations enable row level security;
alter table public.rate_limits enable row level security;

-- ── Privileges ─────────────────────────────────────────────────────────────
revoke all on all tables in schema public from anon, authenticated;
grant all on all tables in schema public to service_role;

-- Catalogue: read-only
grant select on public.learning_materials to authenticated;
grant select, insert, update, delete on public.vocabulary_items to authenticated;

-- Profile rows are created by trigger and deleted with the auth user.
grant select, update on public.profiles to authenticated;
grant select, update on public.user_preferences to authenticated;

-- Learner-owned, learner-written data
grant select, insert, update, delete on
  public.learning_goals,
  public.learning_sessions,
  public.conversations,
  public.conversation_messages,
  public.speech_analytics,
  public.vocabulary_progress,
  public.exam_attempts
to authenticated;

-- AI-generated results: read and delete only
grant select, delete on
  public.session_reports,
  public.grammar_errors,
  public.exam_evaluations
to authenticated;

-- rate_limits: no grants to anon/authenticated (function access only)

-- ── profiles ───────────────────────────────────────────────────────────────
create policy "profiles: read own" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy "profiles: update own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ── user_preferences ───────────────────────────────────────────────────────
create policy "user_preferences: read own" on public.user_preferences
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "user_preferences: update own" on public.user_preferences
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ── Generic owner policies for learner-written tables ─────────────────────
do $$
declare
  t text;
begin
  foreach t in array array['learning_goals', 'learning_sessions', 'conversations', 'exam_attempts']
  loop
    execute format(
      'create policy "%1$s: read own" on public.%1$I for select to authenticated
         using (user_id = (select auth.uid()))', t);
    execute format(
      'create policy "%1$s: insert own" on public.%1$I for insert to authenticated
         with check (user_id = (select auth.uid()))', t);
    execute format(
      'create policy "%1$s: update own" on public.%1$I for update to authenticated
         using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format(
      'create policy "%1$s: delete own" on public.%1$I for delete to authenticated
         using (user_id = (select auth.uid()))', t);
  end loop;
end
$$;

-- ── conversation_messages: respect the transcript-storage preference ──────
create policy "conversation_messages: read own" on public.conversation_messages
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "conversation_messages: insert own when storage enabled" on public.conversation_messages
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.user_preferences p
      where p.user_id = (select auth.uid()) and p.store_transcripts
    )
  );

create policy "conversation_messages: update own when storage enabled" on public.conversation_messages
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.user_preferences p
      where p.user_id = (select auth.uid()) and p.store_transcripts
    )
  );

create policy "conversation_messages: delete own" on public.conversation_messages
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- ── speech_analytics: camera observations only with consent ───────────────
create policy "speech_analytics: read own" on public.speech_analytics
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "speech_analytics: insert own" on public.speech_analytics
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (
      vision_observations is null
      or exists (
        select 1 from public.user_preferences p
        where p.user_id = (select auth.uid()) and p.camera_analysis_enabled
      )
    )
  );

create policy "speech_analytics: update own" on public.speech_analytics
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (
      vision_observations is null
      or exists (
        select 1 from public.user_preferences p
        where p.user_id = (select auth.uid()) and p.camera_analysis_enabled
      )
    )
  );

create policy "speech_analytics: delete own" on public.speech_analytics
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- ── AI-generated results: read & delete own ───────────────────────────────
do $$
declare
  t text;
begin
  foreach t in array array['session_reports', 'grammar_errors', 'exam_evaluations']
  loop
    execute format(
      'create policy "%1$s: read own" on public.%1$I for select to authenticated
         using (user_id = (select auth.uid()))', t);
    execute format(
      'create policy "%1$s: delete own" on public.%1$I for delete to authenticated
         using (user_id = (select auth.uid()))', t);
  end loop;
end
$$;

-- ── learning_materials: published catalogue ───────────────────────────────
create policy "learning_materials: read published" on public.learning_materials
  for select to authenticated
  using (is_published);

-- ── vocabulary_items: catalogue + own items ───────────────────────────────
create policy "vocabulary_items: read catalogue and own" on public.vocabulary_items
  for select to authenticated
  using (created_by is null or created_by = (select auth.uid()));

create policy "vocabulary_items: insert own" on public.vocabulary_items
  for insert to authenticated
  with check (created_by = (select auth.uid()));

create policy "vocabulary_items: update own" on public.vocabulary_items
  for update to authenticated
  using (created_by = (select auth.uid()))
  with check (created_by = (select auth.uid()));

create policy "vocabulary_items: delete own" on public.vocabulary_items
  for delete to authenticated
  using (created_by = (select auth.uid()));

-- ── vocabulary_progress: own, on visible items and own sessions ───────────
create policy "vocabulary_progress: read own" on public.vocabulary_progress
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "vocabulary_progress: insert own" on public.vocabulary_progress
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    -- RLS on vocabulary_items limits this to catalogue items and the user's own.
    and exists (select 1 from public.vocabulary_items i where i.id = item_id)
    and (
      source_session_id is null
      or exists (
        select 1 from public.learning_sessions s
        where s.id = source_session_id and s.user_id = (select auth.uid())
      )
    )
  );

create policy "vocabulary_progress: update own" on public.vocabulary_progress
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.vocabulary_items i where i.id = item_id)
    and (
      source_session_id is null
      or exists (
        select 1 from public.learning_sessions s
        where s.id = source_session_id and s.user_id = (select auth.uid())
      )
    )
  );

create policy "vocabulary_progress: delete own" on public.vocabulary_progress
  for delete to authenticated
  using (user_id = (select auth.uid()));
