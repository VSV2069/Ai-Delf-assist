-- ─────────────────────────────────────────────────────────────────────────────
-- DELF AI Examiner — initial schema
-- Enums, tables, constraints, indexes and updated_at triggers.
-- RLS policies and grants live in the next migration; functions after that.
-- Keep enums in sync with src/domain/*.ts (enforced by a unit test).
-- ─────────────────────────────────────────────────────────────────────────────

-- ── Enums ───────────────────────────────────────────────────────────────────
create type public.cefr_level as enum ('A1', 'A2', 'B1', 'B2', 'C1', 'C2');
create type public.teacher_mode as enum ('friendly', 'strict', 'examiner');
create type public.learning_objective as enum (
  'delf_exam', 'dalf_exam', 'travel', 'work', 'study_abroad', 'relocation', 'personal'
);
create type public.learning_intensity as enum ('light', 'regular', 'intensive');
create type public.main_difficulty as enum (
  'speaking_fluency', 'grammar', 'vocabulary', 'pronunciation', 'listening', 'confidence'
);
create type public.conversation_style as enum ('casual', 'balanced', 'academic');
create type public.session_kind as enum ('lesson', 'practice', 'exam', 'placement');
create type public.session_status as enum ('created', 'active', 'completed', 'abandoned', 'failed');
create type public.message_role as enum ('student', 'teacher', 'system');
create type public.language_issue_category as enum (
  'grammar', 'conjugation', 'agreement', 'syntax', 'vocabulary', 'register', 'pronunciation'
);
create type public.material_kind as enum (
  'speaking_topic', 'grammar_lesson', 'vocabulary_set', 'listening', 'reading', 'writing', 'exam_scenario'
);
create type public.vocabulary_status as enum ('new', 'learning', 'review', 'mastered');
create type public.exam_attempt_status as enum ('in_progress', 'completed', 'abandoned');

-- ── Helpers ─────────────────────────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- True when `tz` is a time zone name PostgreSQL understands (e.g. 'Europe/Paris').
create or replace function public.is_valid_timezone(tz text)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
begin
  if tz is null or char_length(tz) > 64 then
    return false;
  end if;
  perform now() at time zone tz;
  return true;
exception
  when others then
    return false;
end;
$$;

-- ── Profiles & preferences ─────────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) between 1 and 80),
  current_level public.cefr_level,
  target_level public.cefr_level,
  timezone text not null default 'UTC' check (public.is_valid_timezone(timezone)),
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_target_not_below_current
    check (target_level is null or current_level is null or target_level >= current_level)
);
comment on table public.profiles is 'One row per auth user; created by handle_new_user().';

create table public.user_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  teacher_mode public.teacher_mode not null default 'friendly',
  conversation_style public.conversation_style not null default 'balanced',
  support_language text not null default 'en' check (support_language in ('en', 'fr')),
  speech_speed numeric(3, 2) not null default 1.00 check (speech_speed between 0.50 and 1.50),
  subtitles_enabled boolean not null default true,
  store_transcripts boolean not null default true,
  camera_analysis_enabled boolean not null default false,
  pause_nudge_seconds smallint not null default 8 check (pause_nudge_seconds between 3 and 60),
  pause_help_seconds smallint not null default 20 check (pause_help_seconds between 5 and 120),
  data_retention_days integer check (data_retention_days is null or data_retention_days >= 7),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_preferences_pause_order check (pause_help_seconds > pause_nudge_seconds)
);
comment on column public.user_preferences.store_transcripts is
  'When false, conversation_messages inserts are rejected by RLS.';
comment on column public.user_preferences.data_retention_days is
  'Transcripts older than this are purged by purge_expired_user_data(); null = keep.';

create table public.learning_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  objective public.learning_objective not null,
  intensity public.learning_intensity not null,
  main_difficulty public.main_difficulty not null,
  target_level public.cefr_level not null,
  target_exam_date date,
  weekly_minutes_goal smallint not null check (weekly_minutes_goal between 10 and 2000),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index learning_goals_one_active_per_user on public.learning_goals (user_id) where is_active;
create index learning_goals_user_id_idx on public.learning_goals (user_id);

-- ── Catalogue ──────────────────────────────────────────────────────────────
create table public.learning_materials (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  kind public.material_kind not null,
  level public.cefr_level not null,
  title text not null check (char_length(title) between 1 and 160),
  summary text not null default '' check (char_length(summary) <= 600),
  content jsonb not null default '{}'::jsonb check (jsonb_typeof(content) = 'object'),
  tags text[] not null default '{}',
  estimated_minutes smallint check (estimated_minutes is null or estimated_minutes between 1 and 240),
  is_published boolean not null default false,
  version integer not null default 1 check (version >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index learning_materials_kind_level_idx on public.learning_materials (kind, level) where is_published;

-- ── Sessions & conversations ───────────────────────────────────────────────
create table public.learning_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind public.session_kind not null,
  mode public.teacher_mode not null,
  level public.cefr_level not null,
  material_id uuid references public.learning_materials (id) on delete set null,
  topic text check (topic is null or char_length(topic) <= 200),
  status public.session_status not null default 'created',
  started_at timestamptz,
  ended_at timestamptz,
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  realtime_model text check (realtime_model is null or char_length(realtime_model) <= 100),
  avatar_provider text check (avatar_provider is null or char_length(avatar_provider) <= 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Lets child tables enforce "same owner" with composite foreign keys.
  constraint learning_sessions_id_user_unique unique (id, user_id),
  constraint learning_sessions_time_order
    check (ended_at is null or started_at is null or ended_at >= started_at)
);
create index learning_sessions_user_created_idx on public.learning_sessions (user_id, created_at desc);
create index learning_sessions_user_status_idx on public.learning_sessions (user_id, status);
create index learning_sessions_material_id_idx on public.learning_sessions (material_id);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  stage_key text check (stage_key is null or stage_key ~ '^[a-z0-9_]{1,64}$'),
  provider_session_id text check (provider_session_id is null or char_length(provider_session_id) <= 128),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint conversations_id_user_unique unique (id, user_id),
  constraint conversations_session_owner_fkey foreign key (session_id, user_id)
    references public.learning_sessions (id, user_id) on delete cascade
);
create index conversations_session_id_idx on public.conversations (session_id, user_id);
create index conversations_user_id_idx on public.conversations (user_id);

create table public.conversation_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.message_role not null,
  content text not null check (char_length(content) <= 8000),
  provider_item_id text not null check (char_length(provider_item_id) between 1 and 128),
  sequence integer not null check (sequence >= 0),
  offset_ms integer check (offset_ms is null or offset_ms >= 0),
  duration_ms integer check (duration_ms is null or duration_ms >= 0),
  transcription_confidence real
    check (transcription_confidence is null or transcription_confidence between 0 and 1),
  low_confidence_spans jsonb
    check (low_confidence_spans is null or jsonb_typeof(low_confidence_spans) = 'array'),
  created_at timestamptz not null default now(),
  constraint conversation_messages_provider_item_unique unique (conversation_id, provider_item_id),
  constraint conversation_messages_conversation_owner_fkey foreign key (conversation_id, user_id)
    references public.conversations (id, user_id) on delete cascade
);
create index conversation_messages_conversation_seq_idx
  on public.conversation_messages (conversation_id, sequence);
create index conversation_messages_owner_idx on public.conversation_messages (conversation_id, user_id);
create index conversation_messages_user_created_idx on public.conversation_messages (user_id, created_at);

create table public.speech_analytics (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique,
  user_id uuid not null references public.profiles (id) on delete cascade,
  student_speaking_ms integer not null default 0 check (student_speaking_ms >= 0),
  teacher_speaking_ms integer not null default 0 check (teacher_speaking_ms >= 0),
  student_turns integer not null default 0 check (student_turns >= 0),
  words_spoken integer not null default 0 check (words_spoken >= 0),
  words_per_minute real check (words_per_minute is null or words_per_minute >= 0),
  long_pause_count integer not null default 0 check (long_pause_count >= 0),
  longest_pause_ms integer check (longest_pause_ms is null or longest_pause_ms >= 0),
  avg_response_latency_ms integer
    check (avg_response_latency_ms is null or avg_response_latency_ms >= 0),
  nudges_given integer not null default 0 check (nudges_given >= 0),
  vision_observations jsonb
    check (vision_observations is null or jsonb_typeof(vision_observations) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint speech_analytics_session_owner_fkey foreign key (session_id, user_id)
    references public.learning_sessions (id, user_id) on delete cascade
);
create index speech_analytics_owner_idx on public.speech_analytics (session_id, user_id);
create index speech_analytics_user_id_idx on public.speech_analytics (user_id);

-- AI-generated learning feedback. Written by the server (service role) only.
create table public.session_reports (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique,
  user_id uuid not null references public.profiles (id) on delete cascade,
  summary text not null check (char_length(summary) <= 4000),
  metrics jsonb not null check (jsonb_typeof(metrics) = 'object'),
  strengths text[] not null default '{}',
  improvements text[] not null default '{}',
  recommended_next jsonb check (recommended_next is null or jsonb_typeof(recommended_next) = 'object'),
  analysis_model text not null check (char_length(analysis_model) <= 100),
  engine_version text not null check (char_length(engine_version) <= 40),
  created_at timestamptz not null default now(),
  constraint session_reports_session_owner_fkey foreign key (session_id, user_id)
    references public.learning_sessions (id, user_id) on delete cascade
);
create index session_reports_owner_idx on public.session_reports (session_id, user_id);
create index session_reports_user_id_idx on public.session_reports (user_id, created_at desc);

-- AI-detected language issues. Written by the server (service role) only.
create table public.grammar_errors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  session_id uuid not null,
  message_id uuid references public.conversation_messages (id) on delete set null,
  category public.language_issue_category not null,
  rule_key text not null check (rule_key ~ '^[a-z0-9_]+(\.[a-z0-9_]+)*$' and char_length(rule_key) <= 120),
  original_text text not null check (char_length(original_text) between 1 and 500),
  corrected_text text not null check (char_length(corrected_text) between 1 and 500),
  explanation text not null default '' check (char_length(explanation) <= 2000),
  severity smallint not null default 2 check (severity between 1 and 3),
  confidence real not null check (confidence between 0 and 1),
  created_at timestamptz not null default now(),
  constraint grammar_errors_session_owner_fkey foreign key (session_id, user_id)
    references public.learning_sessions (id, user_id) on delete cascade
);
create index grammar_errors_user_rule_idx on public.grammar_errors (user_id, rule_key);
create index grammar_errors_owner_idx on public.grammar_errors (session_id, user_id);
create index grammar_errors_message_id_idx on public.grammar_errors (message_id);

-- ── Vocabulary ─────────────────────────────────────────────────────────────
create table public.vocabulary_items (
  id uuid primary key default gen_random_uuid(),
  lemma text not null check (char_length(lemma) between 1 and 120),
  part_of_speech text not null check (
    part_of_speech in (
      'noun', 'verb', 'adjective', 'adverb', 'expression', 'preposition', 'conjunction', 'pronoun', 'other'
    )
  ),
  level public.cefr_level,
  gender text check (gender is null or gender in ('m', 'f', 'm/f')),
  translation_en text not null check (char_length(translation_en) between 1 and 200),
  example_fr text check (example_fr is null or char_length(example_fr) <= 400),
  example_en text check (example_en is null or char_length(example_en) <= 400),
  tags text[] not null default '{}',
  -- null = shared catalogue item (seeded); otherwise a learner's own item.
  created_by uuid references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index vocabulary_items_catalogue_unique
  on public.vocabulary_items (lower(lemma), part_of_speech) where created_by is null;
create unique index vocabulary_items_user_unique
  on public.vocabulary_items (created_by, lower(lemma), part_of_speech) where created_by is not null;
create index vocabulary_items_created_by_idx on public.vocabulary_items (created_by);
create index vocabulary_items_level_idx on public.vocabulary_items (level);

create table public.vocabulary_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  item_id uuid not null references public.vocabulary_items (id) on delete cascade,
  status public.vocabulary_status not null default 'new',
  ease_factor real not null default 2.5 check (ease_factor between 1.3 and 3.5),
  interval_days integer not null default 0 check (interval_days >= 0),
  repetitions integer not null default 0 check (repetitions >= 0),
  due_at timestamptz not null default now(),
  last_reviewed_at timestamptz,
  times_correct integer not null default 0 check (times_correct >= 0),
  times_incorrect integer not null default 0 check (times_incorrect >= 0),
  source_session_id uuid references public.learning_sessions (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vocabulary_progress_user_item_unique unique (user_id, item_id)
);
create index vocabulary_progress_user_due_idx on public.vocabulary_progress (user_id, due_at);
create index vocabulary_progress_item_id_idx on public.vocabulary_progress (item_id);
create index vocabulary_progress_source_session_idx on public.vocabulary_progress (source_session_id);

-- ── Exams ──────────────────────────────────────────────────────────────────
create table public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  session_id uuid not null unique,
  exam_code text not null check (exam_code ~ '^(delf_(a1|a2|b1|b2)|dalf_(c1|c2))$'),
  level public.cefr_level not null,
  definition_version text not null check (char_length(definition_version) between 1 and 40),
  scenario_key text not null check (scenario_key ~ '^[a-z0-9_-]{1,80}$'),
  status public.exam_attempt_status not null default 'in_progress',
  current_stage_key text check (current_stage_key is null or current_stage_key ~ '^[a-z0-9_]{1,64}$'),
  stage_timings jsonb not null default '[]'::jsonb check (jsonb_typeof(stage_timings) = 'array'),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint exam_attempts_id_user_unique unique (id, user_id),
  constraint exam_attempts_session_owner_fkey foreign key (session_id, user_id)
    references public.learning_sessions (id, user_id) on delete cascade,
  constraint exam_attempts_level_matches_code
    check (lower(level::text) = split_part(exam_code, '_', 2)),
  constraint exam_attempts_completed_consistency
    check ((status = 'completed') = (completed_at is not null))
);
create index exam_attempts_user_created_idx on public.exam_attempts (user_id, created_at desc);
create index exam_attempts_owner_idx on public.exam_attempts (session_id, user_id);

-- AI-generated exam scoring. Written by the server (service role) only.
create table public.exam_evaluations (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null unique,
  user_id uuid not null references public.profiles (id) on delete cascade,
  rubric_version text not null check (char_length(rubric_version) between 1 and 40),
  total_score numeric(5, 2) check (total_score is null or total_score >= 0),
  max_score numeric(5, 2) not null check (max_score > 0),
  criteria jsonb not null check (jsonb_typeof(criteria) = 'array'),
  strengths text[] not null default '{}',
  weaknesses text[] not null default '{}',
  recommendations text[] not null default '{}',
  analysis_model text not null check (char_length(analysis_model) <= 100),
  created_at timestamptz not null default now(),
  constraint exam_evaluations_score_within_max check (total_score is null or total_score <= max_score),
  constraint exam_evaluations_attempt_owner_fkey foreign key (attempt_id, user_id)
    references public.exam_attempts (id, user_id) on delete cascade
);
create index exam_evaluations_owner_idx on public.exam_evaluations (attempt_id, user_id);
create index exam_evaluations_user_id_idx on public.exam_evaluations (user_id, created_at desc);

-- ── Infrastructure: rate limiting ──────────────────────────────────────────
-- Only reachable through consume_rate_limit(); no direct grants or policies.
create table public.rate_limits (
  bucket text not null check (bucket ~ '^[a-z0-9_:.-]{1,64}$'),
  subject uuid not null,
  window_start timestamptz not null,
  count integer not null default 0 check (count >= 0),
  primary key (bucket, subject, window_start)
);
create index rate_limits_window_start_idx on public.rate_limits (window_start);

-- ── updated_at triggers ────────────────────────────────────────────────────
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'user_preferences', 'learning_goals', 'learning_materials', 'learning_sessions',
    'conversations', 'speech_analytics', 'vocabulary_items', 'vocabulary_progress', 'exam_attempts'
  ]
  loop
    execute format(
      'create trigger set_updated_at before update on public.%I
         for each row execute function public.set_updated_at()',
      t
    );
  end loop;
end
$$;
