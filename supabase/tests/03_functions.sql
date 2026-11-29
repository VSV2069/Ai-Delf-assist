-- Behaviour of database functions: sign-up defaults, rate limiting,
-- dashboard statistics (streak) and the retention purge.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

\set user_c '''cccccccc-0000-4000-8000-00000000000c'''
\set user_d '''dddddddd-0000-4000-8000-00000000000d'''
\set claims_c '''{"sub": "cccccccc-0000-4000-8000-00000000000c", "role": "authenticated"}'''
\set claims_d '''{"sub": "dddddddd-0000-4000-8000-00000000000d", "role": "authenticated"}'''

select plan(19);

insert into auth.users (id, email, raw_user_meta_data) values
  (:user_c, 'chloe@example.test', format('{"display_name": "%s", "timezone": "Not/AZone"}', repeat('x', 120))::jsonb),
  (:user_d, 'dmitri@example.test', '{"full_name": "Dmitri"}');

-- ── Sign-up defaults ──────────────────────────────────────────────────────
select results_eq(
  format('select char_length(display_name), timezone from public.profiles where id = %L', :user_c),
  $$values (80, 'UTC'::text)$$,
  'long names are truncated and invalid time zones fall back to UTC'
);
select results_eq(
  format('select display_name from public.profiles where id = %L', :user_d),
  $$values ('Dmitri'::text)$$,
  'full_name metadata is used when display_name is absent'
);
select results_eq(
  format($$select teacher_mode::text, store_transcripts, camera_analysis_enabled, pause_nudge_seconds::int
           from public.user_preferences where user_id = %L$$, :user_c),
  $$values ('friendly'::text, true, false, 8)$$,
  'privacy-conscious default preferences (transcripts on, camera analysis off)'
);
select throws_ok(
  format($$update public.profiles set current_level = 'B2', target_level = 'A2' where id = %L$$, :user_c),
  '23514', null,
  'a target level below the current level is rejected'
);

-- ── Rate limiting ─────────────────────────────────────────────────────────
select throws_ok(
  $$select * from public.consume_rate_limit('realtime:client_secret', 2, 60)$$,
  '42501', null,
  'rate limiting requires an authenticated caller'
);

set local role authenticated;
set local request.jwt.claims = :claims_c;

select results_eq(
  $$select allowed, remaining from public.consume_rate_limit('realtime:client_secret', 2, 60)$$,
  $$values (true, 1)$$,
  'first call is allowed'
);
select results_eq(
  $$select allowed, remaining from public.consume_rate_limit('realtime:client_secret', 2, 60)$$,
  $$values (true, 0)$$,
  'second call is allowed and exhausts the budget'
);
select results_eq(
  $$select allowed, remaining from public.consume_rate_limit('realtime:client_secret', 2, 60)$$,
  $$values (false, 0)$$,
  'third call in the same window is refused'
);
select ok(
  (select reset_at > now() from public.consume_rate_limit('evaluation', 5, 3600)),
  'the reset time is in the future'
);
select throws_ok(
  $$select * from public.consume_rate_limit('Bad Bucket!', 2, 60)$$,
  '22023', null,
  'invalid bucket names are rejected'
);
-- Day 20: only the app's own buckets and windows of at least a minute, so a
-- direct RPC caller cannot add a row per call.
select throws_ok(
  $$select * from public.consume_rate_limit('made:up', 2, 60)$$,
  '22023', 'invalid bucket',
  'well-formed but unknown buckets are rejected'
);
select throws_ok(
  $$select * from public.consume_rate_limit('evaluation', 2, 1)$$,
  '22023', 'invalid window',
  'windows shorter than a minute are rejected'
);

set local request.jwt.claims = :claims_d;
select results_eq(
  $$select allowed from public.consume_rate_limit('realtime:client_secret', 2, 60)$$,
  $$values (true)$$,
  'each learner has an independent budget'
);

-- ── Dashboard statistics ──────────────────────────────────────────────────
select results_eq(
  'select current_streak_days, completed_sessions, total_speaking_seconds from public.get_dashboard_stats()',
  $$values (0, 0, 0::bigint)$$,
  'a new learner starts with empty statistics'
);

reset role;
-- Learner C (UTC): completed sessions today, yesterday and 3 days ago; one abandoned today.
-- Anchored at 12:00 UTC so the test is stable at any time of day.
select (date_trunc('day', now() at time zone 'UTC') + interval '12 hours') at time zone 'UTC' as noon \gset
insert into public.learning_sessions (user_id, kind, mode, level, status, started_at, ended_at, duration_seconds)
values
  (:user_c, 'lesson', 'friendly', 'B1', 'completed', :'noon'::timestamptz - interval '20 minutes', :'noon'::timestamptz, 900),
  (:user_c, 'practice', 'strict', 'B1', 'completed', :'noon'::timestamptz - interval '1 day 20 minutes', :'noon'::timestamptz - interval '1 day', 1200),
  (:user_c, 'exam', 'examiner', 'B1', 'completed', :'noon'::timestamptz - interval '3 days 20 minutes', :'noon'::timestamptz - interval '3 days', 900),
  (:user_c, 'lesson', 'friendly', 'B1', 'abandoned', :'noon'::timestamptz - interval '2 minutes', :'noon'::timestamptz - interval '1 minute', 60);
insert into public.speech_analytics (session_id, user_id, student_speaking_ms)
select id, user_id, 120000 from public.learning_sessions where user_id = :user_c and status = 'completed';

set local role authenticated;
set local request.jwt.claims = :claims_c;
select results_eq(
  $$select current_streak_days, completed_sessions, completed_lessons, completed_exams,
           total_session_seconds, total_speaking_seconds
      from public.get_dashboard_stats()$$,
  $$values (2, 3, 2, 1, 3000::bigint, 360::bigint)$$,
  'streak counts consecutive days up to today; abandoned sessions are ignored'
);

set local request.jwt.claims = :claims_d;
select results_eq(
  'select completed_sessions from public.get_dashboard_stats()',
  $$values (0)$$,
  'statistics never include another learner''s sessions'
);

reset role;
update public.learning_sessions
set ended_at = ended_at - interval '2 days', started_at = started_at - interval '2 days'
where user_id = :user_c and ended_at >= :'noon'::timestamptz - interval '1 day';
set local role authenticated;
set local request.jwt.claims = :claims_c;
select is(
  (select current_streak_days from public.get_dashboard_stats()),
  0,
  'the streak resets when the last completed session is older than yesterday'
);

-- ── Retention purge ───────────────────────────────────────────────────────
reset role;
update public.user_preferences set data_retention_days = 7 where user_id = :user_c;
insert into public.conversations (id, session_id, user_id)
select 'eeeeeeee-0000-4000-8000-00000000000e', id, user_id
from public.learning_sessions where user_id = :user_c and kind = 'exam';
insert into public.conversation_messages (conversation_id, user_id, role, content, provider_item_id, sequence, created_at)
values
  ('eeeeeeee-0000-4000-8000-00000000000e', :user_c, 'student', 'Ancien message', 'old_1', 0, now() - interval '10 days'),
  ('eeeeeeee-0000-4000-8000-00000000000e', :user_c, 'student', 'Message récent', 'new_1', 1, now());

select is(public.purge_expired_user_data(), 1, 'the purge deletes only transcripts past the retention period');
select results_eq(
  format('select content from public.conversation_messages where user_id = %L', :user_c),
  $$values ('Message récent'::text)$$,
  'recent transcripts are kept'
);

select * from finish();
rollback;
