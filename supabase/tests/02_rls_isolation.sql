-- Row-level isolation between two learners (A and B).
-- Scenario 12 of the testing strategy: "Accessing another user's data".
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

\set user_a '''aaaaaaaa-0000-4000-8000-00000000000a'''
\set user_b '''bbbbbbbb-0000-4000-8000-00000000000b'''
\set session_a '''aaaaaaaa-1111-4000-8000-00000000000a'''
\set session_b '''bbbbbbbb-1111-4000-8000-00000000000b'''
\set conv_a '''aaaaaaaa-2222-4000-8000-00000000000a'''
\set conv_b '''bbbbbbbb-2222-4000-8000-00000000000b'''
\set attempt_b '''bbbbbbbb-3333-4000-8000-00000000000b'''
\set vocab_b '''bbbbbbbb-4444-4000-8000-00000000000b'''
\set vocab_catalogue '''cccccccc-4444-4000-8000-00000000000c'''
\set claims_a '''{"sub": "aaaaaaaa-0000-4000-8000-00000000000a", "role": "authenticated"}'''

select plan(43);

-- ── Fixtures (as the database owner; RLS does not apply) ─────────────────
insert into auth.users (id, email, raw_user_meta_data) values
  (:user_a, 'alice@example.test', '{"display_name": "  Alice  ", "timezone": "Europe/Paris"}'),
  (:user_b, 'bruno@example.test', '{}');

insert into public.learning_materials (slug, kind, level, title, is_published) values
  ('test-published-topic', 'speaking_topic', 'A1', 'Published topic', true),
  ('test-draft-topic', 'speaking_topic', 'A1', 'Draft topic', false);

insert into public.learning_sessions (id, user_id, kind, mode, level, status) values
  (:session_a, :user_a, 'lesson', 'friendly', 'B1', 'active'),
  (:session_b, :user_b, 'exam', 'examiner', 'B1', 'completed');
insert into public.conversations (id, session_id, user_id) values
  (:conv_a, :session_a, :user_a),
  (:conv_b, :session_b, :user_b);
insert into public.conversation_messages (conversation_id, user_id, role, content, provider_item_id, sequence)
values (:conv_b, :user_b, 'student', 'Je voudrais un café.', 'item_b_1', 0);
insert into public.speech_analytics (session_id, user_id, student_speaking_ms)
values (:session_b, :user_b, 60000);
insert into public.session_reports (session_id, user_id, summary, metrics, analysis_model, engine_version)
values (:session_b, :user_b, 'Bonne séance.', '{}', 'test-model', 'test');
insert into public.grammar_errors (user_id, session_id, category, rule_key, original_text, corrected_text, confidence)
values (:user_b, :session_b, 'conjugation', 'passe_compose.auxiliary_etre', 'j''ai allé', 'je suis allé', 0.9);
insert into public.learning_goals (user_id, objective, intensity, main_difficulty, target_level, weekly_minutes_goal)
values (:user_b, 'delf_exam', 'regular', 'grammar', 'B2', 120);
insert into public.exam_attempts (id, user_id, session_id, exam_code, level, definition_version, scenario_key)
values (:attempt_b, :user_b, :session_b, 'delf_b1', 'B1', '1', 'test-scenario');
insert into public.exam_evaluations (attempt_id, user_id, rubric_version, max_score, criteria, analysis_model)
values (:attempt_b, :user_b, '1', 25, '[]', 'test-model');
insert into public.vocabulary_items (id, lemma, part_of_speech, translation_en, created_by) values
  (:vocab_b, 'flâner', 'verb', 'to stroll', :user_b),
  (:vocab_catalogue, 'test-bonjour', 'expression', 'hello', null);

-- ── Sign-up trigger ───────────────────────────────────────────────────────
select results_eq(
  format('select display_name, timezone from public.profiles where id = %L', :user_a),
  $$values ('Alice'::text, 'Europe/Paris'::text)$$,
  'sign-up creates a trimmed profile with the requested time zone'
);
select is(
  (select count(*)::int from public.user_preferences where user_id in (:user_a, :user_b)),
  2,
  'sign-up creates default preferences'
);

-- ── Act as learner A ──────────────────────────────────────────────────────
set local role authenticated;
set local request.jwt.claims = :claims_a;

select results_eq('select id from public.profiles', format('values (%L::uuid)', :user_a), 'A sees only their own profile');
select results_eq('select user_id from public.user_preferences', format('values (%L::uuid)', :user_a), 'A sees only their own preferences');
select results_eq('select id from public.learning_sessions', format('values (%L::uuid)', :session_a), 'A sees only their own sessions');
select results_eq('select id from public.conversations', format('values (%L::uuid)', :conv_a), 'A sees only their own conversations');
select is_empty('select 1 from public.conversation_messages', 'A cannot read B''s transcript');
select is_empty('select 1 from public.speech_analytics', 'A cannot read B''s speech analytics');
select is_empty('select 1 from public.session_reports', 'A cannot read B''s report');
select is_empty('select 1 from public.grammar_errors', 'A cannot read B''s mistakes');
select is_empty('select 1 from public.learning_goals', 'A cannot read B''s goals');
select is_empty('select 1 from public.exam_attempts', 'A cannot read B''s exam attempts');
select is_empty('select 1 from public.exam_evaluations', 'A cannot read B''s exam evaluations');
select results_eq(
  format('select id from public.vocabulary_items where id in (%L, %L)', :vocab_b, :vocab_catalogue),
  format('values (%L::uuid)', :vocab_catalogue),
  'A sees catalogue vocabulary but not B''s private items'
);
select results_eq(
  $$select slug from public.learning_materials where slug like 'test-%'$$,
  $$values ('test-published-topic'::text)$$,
  'A sees published materials only'
);

-- Writes on behalf of someone else
select throws_ok(
  format($$insert into public.learning_sessions (user_id, kind, mode, level) values (%L, 'lesson', 'friendly', 'A1')$$, :user_b),
  '42501', null,
  'A cannot create a session owned by B'
);
select lives_ok(
  $$insert into public.learning_sessions (user_id, kind, mode, level) values (auth.uid(), 'practice', 'strict', 'B1')$$,
  'A can create their own session'
);
-- A distinct stage key avoids the (session, stage) unique index, so the composite
-- same-owner foreign key is what refuses the row.
select throws_ok(
  format('insert into public.conversations (session_id, user_id, stage_key) values (%L, %L, %L)', :session_b, :user_a, 'intrusion'),
  '23503', null,
  'A cannot attach a conversation to B''s session'
);
select throws_ok(
  format($$insert into public.conversation_messages (conversation_id, user_id, role, content, provider_item_id, sequence)
           values (%L, %L, 'student', 'x', 'item_x', 1)$$, :conv_b, :user_b),
  '42501', null,
  'A cannot write messages as B'
);
select throws_ok(
  format($$insert into public.conversation_messages (conversation_id, user_id, role, content, provider_item_id, sequence)
           values (%L, %L, 'student', 'x', 'item_y', 1)$$, :conv_b, :user_a),
  '23503', null,
  'A cannot add messages to B''s conversation'
);
select throws_ok(
  format($$update public.learning_sessions set user_id = %L where id = %L$$, :user_b, :session_a),
  '42501', null,
  'A cannot hand a session over to B'
);
with changed as (update public.learning_sessions set topic = 'hijacked' where id = :session_b returning 1)
select is(count(*)::int, 0, 'A cannot update B''s session') from changed;
with changed as (update public.user_preferences set store_transcripts = false where user_id = :user_b returning 1)
select is(count(*)::int, 0, 'A cannot change B''s preferences') from changed;
with removed as (delete from public.learning_sessions where id = :session_b returning 1)
select is(count(*)::int, 0, 'A cannot delete B''s session') from removed;
with removed as (delete from public.vocabulary_items where id = :vocab_catalogue returning 1)
select is(count(*)::int, 0, 'A cannot delete catalogue vocabulary') from removed;

-- AI results cannot be forged by the learner
select throws_ok(
  format($$insert into public.session_reports (session_id, user_id, summary, metrics, analysis_model, engine_version)
           values (%L, %L, 'Parfait !', '{}', 'fake', 'fake')$$, :session_a, :user_a),
  '42501', null,
  'A cannot write their own AI report'
);
select throws_ok(
  format($$insert into public.grammar_errors (user_id, session_id, category, rule_key, original_text, corrected_text, confidence)
           values (%L, %L, 'grammar', 'x', 'a', 'b', 1)$$, :user_a, :session_a),
  '42501', null,
  'A cannot write AI-detected mistakes'
);
select throws_ok('select * from public.rate_limits', '42501', null, 'A cannot read rate limits');

-- Transcript storage preference is enforced by the database
update public.user_preferences set store_transcripts = false where user_id = auth.uid();
select throws_ok(
  format($$insert into public.conversation_messages (conversation_id, user_id, role, content, provider_item_id, sequence)
           values (%L, auth.uid(), 'student', 'Bonjour', 'item_a_1', 0)$$, :conv_a),
  '42501', null,
  'transcripts are rejected while storage is disabled'
);
update public.user_preferences set store_transcripts = true where user_id = auth.uid();
select lives_ok(
  format($$insert into public.conversation_messages (conversation_id, user_id, role, content, provider_item_id, sequence)
           values (%L, auth.uid(), 'student', 'Bonjour', 'item_a_1', 0)$$, :conv_a),
  'transcripts are stored when storage is enabled'
);
select throws_ok(
  format($$insert into public.conversation_messages (conversation_id, user_id, role, content, provider_item_id, sequence)
           values (%L, auth.uid(), 'student', 'Bonjour', 'item_a_1', 1)$$, :conv_a),
  '23505', null,
  'the same provider item cannot be stored twice'
);

-- Camera observations require consent
select throws_ok(
  format($$insert into public.speech_analytics (session_id, user_id, vision_observations)
           values (%L, auth.uid(), '{"face_out_of_frame_seconds": 12}')$$, :session_a),
  '42501', null,
  'camera observations are rejected without consent'
);
update public.user_preferences set camera_analysis_enabled = true where user_id = auth.uid();
select lives_ok(
  format($$insert into public.speech_analytics (session_id, user_id, vision_observations)
           values (%L, auth.uid(), '{"face_out_of_frame_seconds": 12}')$$, :session_a),
  'camera observations are stored with consent'
);

-- Vocabulary progress only on visible items and own sessions
select throws_ok(
  format('insert into public.vocabulary_progress (user_id, item_id) values (auth.uid(), %L)', :vocab_b),
  '42501', null,
  'A cannot track progress on B''s private vocabulary'
);
select throws_ok(
  format('insert into public.vocabulary_progress (user_id, item_id, source_session_id) values (auth.uid(), %L, %L)', :vocab_catalogue, :session_b),
  '42501', null,
  'A cannot link progress to B''s session'
);
select lives_ok(
  format('insert into public.vocabulary_progress (user_id, item_id, source_session_id) values (auth.uid(), %L, %L)', :vocab_catalogue, :session_a),
  'A can track catalogue vocabulary from their own session'
);
select lives_ok(
  $$insert into public.vocabulary_items (lemma, part_of_speech, translation_en, created_by)
    values ('chouette', 'adjective', 'great', auth.uid())$$,
  'A can add a private vocabulary item'
);
select throws_ok(
  $$insert into public.vocabulary_items (lemma, part_of_speech, translation_en, created_by)
    values ('faux', 'adjective', 'fake', null)$$,
  '42501', null,
  'A cannot add items to the shared catalogue'
);

-- Data deletion cascades
select lives_ok(format('delete from public.learning_sessions where id = %L', :session_a), 'A can delete their own session');
select is_empty(
  format('select 1 from public.conversations where session_id = %L', :session_a),
  'deleting a session removes its conversations'
);

-- ── Anonymous visitors see nothing ────────────────────────────────────────
reset role;
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select throws_ok('select * from public.learning_materials', '42501', null, 'anon cannot read the catalogue');
select throws_ok('select * from public.profiles', '42501', null, 'anon cannot read profiles');

-- ── Account deletion removes everything ───────────────────────────────────
reset role;
delete from auth.users where id = :user_b;
select is(
  (select count(*)::int from public.learning_sessions where user_id = :user_b)
  + (select count(*)::int from public.conversation_messages where user_id = :user_b)
  + (select count(*)::int from public.exam_evaluations where user_id = :user_b)
  + (select count(*)::int from public.vocabulary_items where created_by = :user_b),
  0,
  'deleting the auth user deletes all of their data'
);

select * from finish();
rollback;
