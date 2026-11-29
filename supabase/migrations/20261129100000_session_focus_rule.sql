-- Day 16: targeted practice. A practice conversation can focus on one language
-- rule from the learner's mistakes (controlled vocabulary in
-- src/domain/language-rules.ts). Learners already insert their own sessions
-- (table-level grant + RLS); the column only needs a format check.
alter table public.learning_sessions
  add column focus_rule_key text
    check (focus_rule_key is null or (
      char_length(focus_rule_key) <= 80
      and focus_rule_key ~ '^[a-z0-9_]+(\.[a-z0-9_]+)*$'
    ));

comment on column public.learning_sessions.focus_rule_key is
  'Language rule a targeted practice conversation works on (null for other sessions).';
