-- Onboarding, learning-data deletion and weekly statistics.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

\set user_e '''eeeeeeee-0000-4000-8000-0000000000e1'''
\set user_f '''ffffffff-0000-4000-8000-0000000000f1'''
\set claims_e '''{"sub": "eeeeeeee-0000-4000-8000-0000000000e1", "role": "authenticated"}'''
\set claims_f '''{"sub": "ffffffff-0000-4000-8000-0000000000f1", "role": "authenticated"}'''

select plan(17);

insert into auth.users (id, email, raw_user_meta_data) values
  (:user_e, 'emma@example.test', '{"display_name": "Emma"}'),
  (:user_f, 'farid@example.test', '{"display_name": "Farid"}');

select throws_ok(
  $$select public.complete_onboarding('A2', 'B1', 'travel', 'regular', 'grammar', 'casual', 120::smallint)$$,
  '42501', null,
  'onboarding requires an authenticated learner'
);

set local role authenticated;
set local request.jwt.claims = :claims_e;

select throws_ok(
  $$select public.complete_onboarding('B2', 'A2', 'travel', 'regular', 'grammar', 'casual', 120::smallint)$$,
  '22023', null,
  'a target level below the current level is rejected'
);
select throws_ok(
  $$select public.complete_onboarding('A2', 'B1', 'delf_exam', 'regular', 'grammar', 'casual', 120::smallint, current_date - 30)$$,
  '22023', null,
  'a past exam date is rejected'
);

select lives_ok(
  $$select public.complete_onboarding('A2', 'B1', 'delf_exam', 'intensive', 'speaking_fluency', 'academic', 300::smallint, current_date + 60)$$,
  'a valid learning profile is saved'
);
select results_eq(
  $$select current_level::text, target_level::text, onboarding_completed_at is not null from public.profiles$$,
  $$values ('A2'::text, 'B1'::text, true)$$,
  'levels are stored and onboarding is marked complete'
);
select results_eq(
  'select conversation_style::text from public.user_preferences',
  $$values ('academic'::text)$$,
  'conversation style is stored in preferences'
);
select results_eq(
  $$select objective::text, intensity::text, main_difficulty::text, weekly_minutes_goal::int, is_active
      from public.learning_goals$$,
  $$values ('delf_exam'::text, 'intensive'::text, 'speaking_fluency'::text, 300, true)$$,
  'an active learning goal is created'
);

select onboarding_completed_at as first_completed from public.profiles \gset
select lives_ok(
  $$select public.complete_onboarding('B1', 'B2', 'work', 'regular', 'vocabulary', 'balanced', 120::smallint)$$,
  'the profile can be updated later'
);
select is(
  (select count(*)::int from public.learning_goals where is_active),
  1,
  'only one goal is active after an update'
);
select is(
  (select count(*)::int from public.learning_goals),
  2,
  'the previous goal is kept as history'
);
select is(
  (select onboarding_completed_at from public.profiles),
  :'first_completed'::timestamptz,
  'the original onboarding date is preserved'
);

-- Learner F is never affected by E's calls.
reset role;
select results_eq(
  format('select current_level, onboarding_completed_at from public.profiles where id = %L', :user_f),
  $$values (null::public.cefr_level, null::timestamptz)$$,
  'other learners are untouched'
);

-- ── Weekly statistics ─────────────────────────────────────────────────────
insert into public.learning_sessions (user_id, kind, mode, level, status, started_at, ended_at, duration_seconds)
values
  (:user_e, 'lesson', 'friendly', 'B1', 'completed', now() - interval '10 minutes', now(), 600),
  (:user_e, 'lesson', 'friendly', 'B1', 'completed', now() - interval '30 days', now() - interval '30 days' + interval '10 minutes', 900),
  (:user_f, 'lesson', 'friendly', 'A1', 'completed', now() - interval '10 minutes', now(), 1200);

set local role authenticated;
set local request.jwt.claims = :claims_e;
select results_eq(
  'select week_session_seconds, total_session_seconds from public.get_dashboard_stats()',
  $$values (600::bigint, 1500::bigint)$$,
  'weekly practice time only counts this week''s sessions'
);

-- ── Delete my learning data ───────────────────────────────────────────────
insert into public.vocabulary_items (lemma, part_of_speech, translation_en, created_by)
values ('test-chouette', 'adjective', 'great', auth.uid());
select is(public.delete_my_learning_data(), 2, 'both of E''s sessions are deleted');
select is_empty('select 1 from public.learning_sessions', 'E has no sessions left');
select results_eq(
  'select current_level::text from public.profiles',
  $$values ('B1'::text)$$,
  'the learning profile and account are kept'
);

reset role;
select is(
  (select count(*)::int from public.learning_sessions where user_id = :user_f),
  1,
  'another learner''s sessions survive'
);

select * from finish();
rollback;
