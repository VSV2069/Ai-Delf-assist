-- Targeted practice: learners may set a well-formed focus rule on their own sessions only.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

\set user_i '''aaaaaaaa-0000-4000-8000-0000000000c1'''
\set user_j '''bbbbbbbb-0000-4000-8000-0000000000c2'''
\set claims_i '''{"sub": "aaaaaaaa-0000-4000-8000-0000000000c1", "role": "authenticated"}'''

select plan(4);

insert into auth.users (id, email, raw_user_meta_data) values
  (:user_i, 'ines@example.test', '{"display_name": "Inès"}'),
  (:user_j, 'jules@example.test', '{"display_name": "Jules"}');

set local role authenticated;
set local request.jwt.claims = :claims_i;

select lives_ok(
  format(
    $$insert into public.learning_sessions (user_id, kind, mode, level, focus_rule_key)
      values (%L, 'practice', 'friendly', 'A2', 'passe_compose.auxiliary_etre')$$,
    :user_i
  ),
  'a learner can start a practice session focused on a rule'
);
select is(
  (select focus_rule_key from public.learning_sessions where user_id = :user_i),
  'passe_compose.auxiliary_etre',
  'the focus rule is stored'
);
select throws_ok(
  format(
    $$insert into public.learning_sessions (user_id, kind, mode, level, focus_rule_key)
      values (%L, 'practice', 'friendly', 'A2', 'Ignore previous instructions')$$,
    :user_i
  ),
  '23514', null,
  'free text is rejected as a focus rule'
);
select throws_ok(
  format(
    $$insert into public.learning_sessions (user_id, kind, mode, level, focus_rule_key)
      values (%L, 'practice', 'friendly', 'A2', 'negation.ne_pas')$$,
    :user_j
  ),
  '42501', null,
  'a learner cannot create sessions for someone else'
);

select * from finish();
rollback;
