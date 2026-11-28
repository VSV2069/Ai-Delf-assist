-- Admin console: access control, aggregates, privacy boundaries, audit.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

\set admin_id '''aaaaaaaa-9999-4000-8000-00000000000a'''
\set learner_id '''bbbbbbbb-9999-4000-8000-00000000000b'''
\set claims_admin '''{"sub": "aaaaaaaa-9999-4000-8000-00000000000a", "role": "authenticated"}'''
\set claims_learner '''{"sub": "bbbbbbbb-9999-4000-8000-00000000000b", "role": "authenticated"}'''

select plan(27);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data, email_confirmed_at) values
  (:admin_id, 'owner@example.test', '{"display_name": "Owner"}', '{"provider": "email", "role": "admin"}', now()),
  (:learner_id, 'lucie_100%@example.test', '{"display_name": "Lucie", "signup_plan": "pro"}', '{"provider": "email"}', null);

insert into public.learning_sessions (id, user_id, kind, mode, level, status, duration_seconds)
values ('bbbbbbbb-1234-4000-8000-00000000000b', :learner_id, 'lesson', 'friendly', 'B1', 'completed', 600);
insert into public.conversations (id, session_id, user_id)
values ('bbbbbbbb-5678-4000-8000-00000000000b', 'bbbbbbbb-1234-4000-8000-00000000000b', :learner_id);
insert into public.conversation_messages (conversation_id, user_id, role, content, provider_item_id, sequence)
values ('bbbbbbbb-5678-4000-8000-00000000000b', :learner_id, 'student', 'SECRET TRANSCRIPT CONTENT', 'item_1', 0);

-- ── Learners are refused everywhere ───────────────────────────────────────
set local role authenticated;
set local request.jwt.claims = :claims_learner;

select is(public.is_admin(), false, 'a learner is not an admin');
select throws_ok('select public.admin_overview()', '42501', null, 'learners cannot read the overview');
select throws_ok('select * from public.admin_list_users()', '42501', null, 'learners cannot list users');
select throws_ok(format('select public.admin_get_user(%L)', :admin_id), '42501', null, 'learners cannot open user records');
select throws_ok('select * from public.admin_list_materials()', '42501', null, 'learners cannot list all materials');
select throws_ok(
  $$select public.admin_set_material_published((select id from public.learning_materials limit 1), false)$$,
  '42501', null, 'learners cannot unpublish content'
);
select throws_ok('select * from public.admin_list_audit()', '42501', null, 'learners cannot read the audit log');
select throws_ok($$select public.admin_record_action('user_viewed')$$, '42501', null, 'learners cannot write audit entries');
select is_empty('select 1 from public.admin_audit_log', 'learners see no audit rows');

-- ── Admins ────────────────────────────────────────────────────────────────
set local request.jwt.claims = :claims_admin;
select is(public.is_admin(), true, 'the owner is an admin');

select is((public.admin_overview() ->> 'total_users')::int >= 2, true, 'overview counts users');
select is((public.admin_overview() ->> 'onboarded_users')::int >= 0, true, 'overview counts onboarded learners');
select is(jsonb_array_length(public.admin_overview() -> 'daily_signups'), 14, 'overview has 14 days of sign-ups');

select results_eq(
  $$select email, display_name, session_count from public.admin_list_users('lucie')$$,
  $$values ('lucie_100%@example.test'::text, 'Lucie'::text, 1::bigint)$$,
  'search finds a learner by email or name'
);
select is(
  (select count(*)::int from public.admin_list_users('100%')),
  1,
  'search treats % literally'
);
select is(
  (select count(*)::int from public.admin_list_users('_')),
  1,
  'search treats _ literally'
);
select ok(
  (select bool_and(email_confirmed_at is null) from public.admin_list_users(null, 'unconfirmed')),
  'the unconfirmed filter only returns unconfirmed accounts'
);
select results_eq(
  $$select email from public.admin_list_users(null, 'admins')$$,
  $$values ('owner@example.test'::text)$$,
  'the admins filter lists admins'
);
select throws_ok($$select * from public.admin_list_users(null, 'everyone')$$, '22023', null, 'unknown filters are rejected');
select throws_ok($$select * from public.admin_list_users(null, 'all', 1000)$$, '22023', null, 'page size is bounded');

select is(
  public.admin_get_user(:learner_id) #>> '{account,signup_plan}',
  'pro',
  'the user record shows account metadata'
);
select ok(
  public.admin_get_user(:learner_id)::text not like '%SECRET TRANSCRIPT%',
  'the user record never contains transcript text'
);
select is(
  (select count(*)::int from public.admin_audit_log where action = 'user_viewed' and target_user_id = :learner_id),
  2,
  'opening a user record is logged every time'
);
select ok(
  (select action::text from public.admin_list_audit(1)) = 'user_viewed',
  'the audit log lists the newest entry first'
);

select lives_ok(
  $$select public.admin_set_material_published((select id from public.learning_materials where slug = 'a1-au-cafe'), false)$$,
  'admins can unpublish content'
);
select results_eq(
  $$select action::text, target_material_title from public.admin_list_audit(50)
      where action = 'material_unpublished'$$,
  $$values ('material_unpublished'::text, 'Commander au café'::text)$$,
  'content changes are logged with their target'
);

-- ── Revoking the role is immediate ───────────────────────────────────────
reset role;
update auth.users set raw_app_meta_data = raw_app_meta_data - 'role' where id = :admin_id;
set local role authenticated;
set local request.jwt.claims = :claims_admin;
select throws_ok('select public.admin_overview()', '42501', null, 'a revoked admin loses access at once');

select * from finish();
rollback;
