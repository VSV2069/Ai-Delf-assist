-- Classroom persistence: one conversation per session/stage, idempotent messages,
-- transcript-storage preference enforced by RLS.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

\set user_g '''aaaaaaaa-0000-4000-8000-0000000000a7'''
\set user_h '''bbbbbbbb-0000-4000-8000-0000000000b7'''
\set claims_g '''{"sub": "aaaaaaaa-0000-4000-8000-0000000000a7", "role": "authenticated"}'''
\set claims_h '''{"sub": "bbbbbbbb-0000-4000-8000-0000000000b7", "role": "authenticated"}'''
\set session_g '''aaaaaaaa-1111-4000-8000-0000000000a7'''

select plan(12);

insert into auth.users (id, email, raw_user_meta_data) values
  (:user_g, 'gaelle@example.test', '{"display_name": "Gaëlle"}'),
  (:user_h, 'hamid@example.test', '{"display_name": "Hamid"}');

insert into public.learning_sessions (id, user_id, kind, mode, level, status, started_at)
values (:session_g, :user_g, 'practice', 'friendly', 'B1', 'active', now());

select throws_ok(
  format('select public.ensure_conversation(%L)', :session_g),
  '42501', null,
  'ensure_conversation requires an authenticated learner'
);

set local role authenticated;
set local request.jwt.claims = :claims_g;

select ensure_conversation(:session_g) as conversation_id \gset
select is(
  public.ensure_conversation(:session_g), :'conversation_id'::uuid,
  'the same conversation is returned on repeated calls'
);
select is(
  (select count(*)::int from public.conversations where session_id = :session_g), 1,
  'only one lesson conversation exists per session'
);
select isnt(
  public.ensure_conversation(:session_g, 'monologue'), :'conversation_id'::uuid,
  'an exam stage gets its own conversation'
);

-- Idempotent message upsert keyed by provider item id.
insert into public.conversation_messages
  (conversation_id, user_id, role, content, provider_item_id, sequence)
values (:'conversation_id', :user_g, 'teacher', 'Bonjour ! Qu’avez-vous fait', 'item_t1', 0)
on conflict (conversation_id, provider_item_id)
  do update set content = excluded.content, sequence = excluded.sequence;
insert into public.conversation_messages
  (conversation_id, user_id, role, content, provider_item_id, sequence,
   transcription_confidence, low_confidence_spans)
values
  (:'conversation_id', :user_g, 'teacher', 'Bonjour ! Qu’avez-vous fait ce week-end ?', 'item_t1', 0, null, null),
  (:'conversation_id', :user_g, 'student', 'Je suis allé au marché', 'item_l1', 1, 0.83,
   '[{"start": 13, "end": 15, "confidence": 0.2}]')
on conflict (conversation_id, provider_item_id)
  do update set content = excluded.content, sequence = excluded.sequence;

select is(
  (select count(*)::int from public.conversation_messages where conversation_id = :'conversation_id'),
  2,
  're-sending a message updates it instead of duplicating it'
);
select is(
  (select content from public.conversation_messages where provider_item_id = 'item_t1'),
  'Bonjour ! Qu’avez-vous fait ce week-end ?',
  'the latest text wins'
);

-- Another learner cannot attach a conversation to this session or read it.
set local request.jwt.claims = :claims_h;
select throws_ok(
  format('select public.ensure_conversation(%L)', :session_g),
  'P0002', null,
  'another learner cannot open a conversation on someone else''s session'
);
select is(
  (select count(*)::int from public.conversation_messages), 0,
  'another learner sees no messages'
);

-- Transcript storage off: inserts and updates are refused by RLS.
set local request.jwt.claims = :claims_g;
update public.user_preferences set store_transcripts = false where user_id = :user_g;
select throws_ok(
  format(
    $$insert into public.conversation_messages
        (conversation_id, user_id, role, content, provider_item_id, sequence)
      values (%L, %L, 'student', 'Encore', 'item_l2', 2)$$,
    :'conversation_id', :user_g
  ),
  '42501', null,
  'no transcript is stored when the learner turned storage off'
);
select throws_ok(
  $$update public.conversation_messages set content = 'changed' where provider_item_id = 'item_l1'$$,
  '42501', null,
  'stored messages cannot be rewritten while storage is off'
);
select lives_ok(
  $$delete from public.conversation_messages where provider_item_id = 'item_l1'$$,
  'learners can always delete their messages'
);
select is(
  (select count(*)::int from public.conversation_messages where provider_item_id = 'item_l1'), 0,
  'the message is gone'
);

select * from finish();
rollback;
