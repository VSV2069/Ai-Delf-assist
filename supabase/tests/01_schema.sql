-- Structural guarantees: every table protected, privileges explicit,
-- security-definer functions hardened. Runs with `supabase test db` or
-- `npm run test:db` (local Postgres + shim).
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(31);

-- Required tables exist
select has_table('public', 'profiles', 'profiles exists');
select has_table('public', 'user_preferences', 'user_preferences exists');
select has_table('public', 'learning_goals', 'learning_goals exists');
select has_table('public', 'learning_sessions', 'learning_sessions exists');
select has_table('public', 'conversations', 'conversations exists');
select has_table('public', 'conversation_messages', 'conversation_messages exists');
select has_table('public', 'speech_analytics', 'speech_analytics exists');
select has_table('public', 'grammar_errors', 'grammar_errors exists');
select has_table('public', 'vocabulary_items', 'vocabulary_items exists');
select has_table('public', 'vocabulary_progress', 'vocabulary_progress exists');
select has_table('public', 'exam_attempts', 'exam_attempts exists');
select has_table('public', 'exam_evaluations', 'exam_evaluations exists');
select has_table('public', 'learning_materials', 'learning_materials exists');
select has_table('public', 'session_reports', 'session_reports exists');

-- Enums mirror src/domain
select enum_has_labels('public', 'cefr_level', array['A1', 'A2', 'B1', 'B2', 'C1', 'C2'], 'cefr_level labels');
select enum_has_labels('public', 'teacher_mode', array['friendly', 'strict', 'examiner'], 'teacher_mode labels');

-- RLS everywhere
select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity),
  0,
  'RLS is enabled on every table in public'
);

select is(
  (
    select count(*)::int
    from pg_tables t
    where t.schemaname = 'public'
      and t.tablename <> 'rate_limits'
      and not exists (
        select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = t.tablename
      )
  ),
  0,
  'every table except rate_limits has at least one policy'
);

-- Privileges
select is(
  (
    select count(*)::int
    from information_schema.role_table_grants
    where grantee = 'anon' and table_schema = 'public'
  ),
  0,
  'anon has no privileges on any public table'
);

select ok(
  not has_table_privilege('authenticated', 'public.rate_limits', 'select'),
  'authenticated cannot read rate_limits directly'
);
select ok(
  not has_table_privilege('authenticated', 'public.session_reports', 'insert')
  and not has_table_privilege('authenticated', 'public.session_reports', 'update'),
  'authenticated cannot write AI learning reports'
);
select ok(
  not has_table_privilege('authenticated', 'public.exam_evaluations', 'insert')
  and not has_table_privilege('authenticated', 'public.exam_evaluations', 'update'),
  'authenticated cannot write AI exam evaluations'
);
select ok(
  not has_table_privilege('authenticated', 'public.grammar_errors', 'insert')
  and not has_table_privilege('authenticated', 'public.grammar_errors', 'update'),
  'authenticated cannot write AI-detected errors'
);
select ok(
  not has_table_privilege('authenticated', 'public.profiles', 'insert')
  and not has_table_privilege('authenticated', 'public.profiles', 'delete'),
  'profiles are created by trigger and removed with the auth user only'
);
select ok(
  not has_table_privilege('authenticated', 'public.learning_materials', 'insert'),
  'learning materials are read-only for learners'
);

-- Functions
select is(
  (
    select count(*)::int
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prosecdef
      and not exists (
        select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%'
      )
  ),
  0,
  'every security-definer function pins search_path'
);
select ok(
  not has_function_privilege('anon', 'public.consume_rate_limit(text, integer, integer)', 'execute'),
  'anon cannot consume rate limits'
);
select ok(
  has_function_privilege('authenticated', 'public.consume_rate_limit(text, integer, integer)', 'execute'),
  'authenticated can consume rate limits'
);
select ok(
  not has_function_privilege('authenticated', 'public.purge_expired_user_data()', 'execute'),
  'only the service role can run the retention purge'
);
select ok(
  not has_function_privilege('authenticated', 'public.handle_new_user()', 'execute'),
  'the sign-up trigger function is not callable'
);
select has_trigger('auth', 'users', 'on_auth_user_created', 'sign-up provisioning trigger exists');

select * from finish();
rollback;
