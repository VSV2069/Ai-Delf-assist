# Database Schema (Supabase Postgres)

Status: **implemented (Day 3)** — `supabase/migrations/` is the source of truth;
keep this document in sync. Verified by 157 pgTAP assertions in `supabase/tests/`.

| Migration                                     | Contents                                                                                                    |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `20261128100000_initial_schema.sql`           | enums, tables, constraints, indexes, `updated_at` triggers                                                  |
| `20261128100100_rls_policies.sql`             | RLS enablement, explicit grants, policies                                                                   |
| `20261128100200_functions.sql`                | `handle_new_user`, `consume_rate_limit`, `get_dashboard_stats`, `purge_expired_user_data`                   |
| `20261128100300_onboarding_and_dashboard.sql` | `complete_onboarding`, `delete_my_learning_data`, `get_dashboard_stats` v2 (weekly seconds)                 |
| `20261128100400_admin_console.sql`            | `is_admin`, `admin_audit_log`, admin overview / users / user detail / materials / publish / audit functions |
| `20261128100500_classroom.sql`                | one conversation per (session, stage), `ensure_conversation()`, transcript storage policies                 |
| `20261129100000_session_focus_rule.sql`       | `learning_sessions.focus_rule_key` (targeted practice, controlled vocabulary)                               |
| `20261129100100_pronunciation_materials.sql`  | `pronunciation` material kind                                                                               |
| `20261129100200_retention_schedule.sql`       | `schedule_retention_purge()` (pg_cron daily job for `purge_expired_user_data`)                              |
| `20261129100300_enable_pg_cron.sql`           | enables pg_cron where available (Supabase Cron → Install SQL) and schedules the purge                       |
| `20261129100400_rate_limit_buckets.sql`       | `consume_rate_limit` accepts only the app's buckets and windows of 60 s – 1 day (advisor hardening)         |
| `supabase/seed.sql` (generated)               | 36 learning materials (18 speaking, 6 grammar, 3 each listening/reading/writing/pronunciation), 48 words    |

## Conventions

- `uuid` primary keys (`gen_random_uuid()`), except 1:1 extension tables keyed by `user_id`.
- Every table has `created_at timestamptz not null default now()`; mutable tables also
  have `updated_at` maintained by a shared `set_updated_at()` trigger.
- `profiles.id` references `auth.users(id) on delete cascade`; every other user-owned
  row carries `user_id uuid not null references public.profiles(id) on delete cascade`
  (directly, not only through a parent) so RLS policies stay simple and fast, and
  deleting the auth user deletes everything.
- **Same-owner integrity:** child rows reference their parent with a composite key
  `(parent_id, user_id) → parent(id, user_id)`, so a row can never be attached to
  another learner's session/conversation/attempt — enforced even for the service role.
- **AI-generated results** (`session_reports`, `grammar_errors`, `exam_evaluations`)
  are `select`/`delete` only for learners; the server writes them with the secret key
  so results cannot be forged from the client.
- Privileges are explicit: Supabase's default table grants are revoked and every table
  grants exactly what it needs. `anon` has no access to any table.
- RLS enabled on **every** table. Policies use `(select auth.uid())` (evaluated once per
  statement, per Supabase guidance). No policy grants access to another user's rows.
- snake_case names; enums mirror `src/domain/*.ts` exactly.
- Raw audio/video is never stored. Transcript text is stored only when
  `user_preferences.store_transcripts = true` — **enforced by RLS**, not just the app.
  Camera observations (`speech_analytics.vision_observations`) are likewise rejected
  unless `camera_analysis_enabled = true`. Since 2026-12-01 the app no longer uses the
  camera: it writes `vision_observations = null` and `camera_analysis_enabled = false`
  (columns kept; no migration needed, nothing was ever stored in production).

## Enums

| Enum                      | Values                                                                                     |
| ------------------------- | ------------------------------------------------------------------------------------------ |
| `cefr_level`              | A1, A2, B1, B2, C1, C2                                                                     |
| `teacher_mode`            | friendly, strict, examiner                                                                 |
| `learning_objective`      | delf_exam, dalf_exam, travel, work, study_abroad, relocation, personal                     |
| `learning_intensity`      | light, regular, intensive                                                                  |
| `main_difficulty`         | speaking_fluency, grammar, vocabulary, pronunciation, listening, confidence                |
| `conversation_style`      | casual, balanced, academic                                                                 |
| `session_kind`            | lesson, practice, exam, placement                                                          |
| `session_status`          | created, active, completed, abandoned, failed                                              |
| `message_role`            | student, teacher, system                                                                   |
| `language_issue_category` | grammar, conjugation, agreement, syntax, vocabulary, register, pronunciation               |
| `material_kind`           | speaking_topic, grammar_lesson, vocabulary_set, listening, reading, writing, exam_scenario |
| `vocabulary_status`       | new, learning, review, mastered                                                            |
| `exam_attempt_status`     | in_progress, completed, abandoned                                                          |

## Tables

### `profiles` (1:1 with `auth.users`)

| Column                     | Type                        | Notes                                              |
| -------------------------- | --------------------------- | -------------------------------------------------- |
| `id`                       | uuid PK                     | `references auth.users(id) on delete cascade`      |
| `display_name`             | text                        | 1–80 chars                                         |
| `current_level`            | cefr_level null             | set by onboarding / placement                      |
| `target_level`             | cefr_level null             | check: ≥ current_level (enforced in app + trigger) |
| `timezone`                 | text not null default 'UTC' | streak computation                                 |
| `onboarding_completed_at`  | timestamptz null            | gates the app                                      |
| `created_at`, `updated_at` | timestamptz                 |                                                    |

Created automatically by the `handle_new_user()` trigger (security definer) on
`auth.users` insert, together with `user_preferences`.

### `user_preferences` (1:1)

| Column                    | Type                       | Default                   |
| ------------------------- | -------------------------- | ------------------------- |
| `user_id`                 | uuid PK → auth.users       |                           |
| `teacher_mode`            | teacher_mode               | friendly                  |
| `conversation_style`      | conversation_style         | balanced                  |
| `support_language`        | text check in ('en','fr')  | en                        |
| `speech_speed`            | numeric(3,2) check 0.5–1.5 | 1.00                      |
| `subtitles_enabled`       | boolean                    | true                      |
| `store_transcripts`       | boolean                    | true                      |
| `camera_analysis_enabled` | boolean                    | false                     |
| `pause_nudge_seconds`     | smallint check 3–60        | 8                         |
| `pause_help_seconds`      | smallint check 5–120       | 20                        |
| `data_retention_days`     | integer null check ≥ 7     | null = keep until deleted |

### `learning_goals`

`id`, `user_id`, `objective learning_objective`, `intensity learning_intensity`,
`main_difficulty main_difficulty`, `target_level cefr_level`, `target_exam_date date null`,
`weekly_minutes_goal smallint`, `is_active boolean default true`, timestamps.
Partial unique index: one active goal per user (`where is_active`).

### `learning_materials` (catalogue)

`id`, `slug text unique`, `kind material_kind`, `level cefr_level`, `title`, `summary`,
`content jsonb` (validated by Zod per kind), `tags text[]`, `estimated_minutes smallint`,
`is_published boolean`, `version integer`, timestamps.
RLS: `select` for `authenticated` where `is_published`; writes via migrations/seed only.
Kinds in use (Day 19): `speaking_topic`, `grammar_lesson`, `listening`, `reading`, `writing`,
`pronunciation` (added by migration `20261129100100`); content schemas in
`src/domain/materials.ts`, seed from `src/content/*` (`npm run db:seed:generate`).
`vocabulary_progress` is written by the flashcards (SM-2: `ease_factor`, `interval_days`,
`repetitions`, `due_at`, `status` new → learning → review → mastered at ≥ 21 days).

### `learning_sessions`

| Column                                                      | Type                             | Notes                                                  |
| ----------------------------------------------------------- | -------------------------------- | ------------------------------------------------------ |
| `id`                                                        | uuid PK                          |                                                        |
| `user_id`                                                   | uuid → auth.users                |                                                        |
| `kind`                                                      | session_kind                     |                                                        |
| `mode`                                                      | teacher_mode                     |                                                        |
| `level`                                                     | cefr_level                       | level the teacher adapted to                           |
| `material_id`                                               | uuid null → learning_materials   | topic / lesson                                         |
| `topic`                                                     | text null                        | free-text topic when no material                       |
| `focus_rule_key`                                            | text null                        | Day 16: targeted practice rule (controlled vocabulary) |
| `status`                                                    | session_status default 'created' |                                                        |
| `started_at`, `ended_at`                                    | timestamptz null                 |                                                        |
| `duration_seconds`                                          | integer null                     |                                                        |
| `realtime_model`, `avatar_provider`                         | text null                        | provenance for reports                                 |
| timestamps                                                  |                                  |                                                        |
| Indexes: `(user_id, created_at desc)`, `(user_id, status)`. |

### `conversations`

One transcript thread per session **and exam stage**: lessons and practice use
`stage_key = null`; exams get one per task. Reconnects reuse the same conversation (the
provider items keep their ids). `id`, `session_id → learning_sessions on delete cascade`,
`user_id`, `stage_key text null` (exam task), `provider_session_id text null`,
`started_at`, `ended_at`, timestamps. Indexes `(session_id, user_id)` and
**unique `(session_id, stage_key) nulls not distinct`** (Day 8). Created only through
`ensure_conversation()`, which is safe under concurrent calls.

### `conversation_messages`

| Column                                                                                                         | Type                         | Notes                                                   |
| -------------------------------------------------------------------------------------------------------------- | ---------------------------- | ------------------------------------------------------- |
| `id`                                                                                                           | uuid PK                      |                                                         |
| `conversation_id`                                                                                              | uuid → conversations cascade |                                                         |
| `user_id`                                                                                                      | uuid                         |                                                         |
| `role`                                                                                                         | message_role                 |                                                         |
| `content`                                                                                                      | text                         | final transcript text                                   |
| `provider_item_id`                                                                                             | text                         | OpenAI conversation item id                             |
| `sequence`                                                                                                     | integer                      | ordering within conversation                            |
| `offset_ms`, `duration_ms`                                                                                     | integer null                 | timing relative to conversation start                   |
| `transcription_confidence`                                                                                     | real null                    | 0–1, derived from logprobs when available               |
| `low_confidence_spans`                                                                                         | jsonb null                   | spans the ASR was unsure about — never scored as errors |
| `created_at`                                                                                                   | timestamptz                  |                                                         |
| Unique `(conversation_id, provider_item_id)` → idempotent batched upserts (`POST /api/sessions/:id/messages`). |
| Index `(conversation_id, sequence)`.                                                                           |

### `speech_analytics` (1:1 with session)

`id`, `session_id unique`, `user_id`, `student_speaking_ms`, `teacher_speaking_ms`,
`student_turns`, `words_spoken`, `words_per_minute real`, `long_pause_count`,
`longest_pause_ms`, `avg_response_latency_ms`, `nudges_given`,
`vision_observations jsonb null` (aggregated neutral counts, consent only — Day 18 shape
`visionSummarySchema`: `{ version: 1, measuredSeconds, inFramePercent, partlyOutPercent,
awayFromScreenPercent, mouthMovementWhileSpeakingPercent | null }`), timestamps.

### `grammar_errors` (all language issues)

| Column                                         | Type                                                 | Notes                                                                         |
| ---------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------- |
| `id`                                           | uuid PK                                              |                                                                               |
| `user_id`, `session_id`                        | uuid                                                 |                                                                               |
| `message_id`                                   | uuid null → conversation_messages on delete set null |                                                                               |
| `category`                                     | language_issue_category                              |                                                                               |
| `rule_key`                                     | text                                                 | stable key, e.g. `passe_compose.auxiliary_etre` — drives the weakness tracker |
| `original_text`, `corrected_text`              | text                                                 |                                                                               |
| `explanation`                                  | text                                                 | in the support language                                                       |
| `severity`                                     | smallint 1–3                                         |                                                                               |
| `confidence`                                   | real 0–1                                             | analysis confidence; low-ASR-confidence spans are excluded upstream           |
| `created_at`                                   | timestamptz                                          |                                                                               |
| Indexes `(user_id, rule_key)`, `(session_id)`. |

### `session_reports` (learning feedback; 1:1 with session)

Day 9: `metrics` holds the versioned report body read through `reportMetricsSchema`
(`src/ai/evaluation/learning-feedback.ts`): `{ version: 1, dimensions: { fluency, grammar,
vocabulary, coherence, interaction } → { band, comment, evidence[] }, pronunciation:
"not_assessed", corrections[], vocabulary[], evidenceStored, learnerWords }`.
`recommended_next` = `{ ruleKey | null, reason }`. Written only by the server with the
secret key, after validation against the transcript.

`id`, `session_id unique`, `user_id`, `summary text`, `metrics jsonb` (fluency, grammar,
vocabulary, pronunciation, coherence, interaction → `{ rating, rationale, evidence[] }`
or `{ insufficient_evidence: true }`), `strengths text[]`, `improvements text[]`,
`recommended_next jsonb`, `analysis_model text`, `engine_version text`, `created_at`.

### `vocabulary_items`

Catalogue + user-added items. `id`, `lemma`, `part_of_speech`, `level cefr_level null`,
`gender text null`, `translation_en`, `example_fr`, `example_en`, `tags text[]`,
`created_by uuid null → auth.users cascade` (null = catalogue), timestamps.
Unique `(lemma, part_of_speech) where created_by is null`.
RLS: read catalogue + own; insert/update/delete own only.

### `vocabulary_progress` (spaced repetition, SM-2 style)

`id`, `user_id`, `item_id → vocabulary_items cascade`, `status vocabulary_status`,
`ease_factor real default 2.5`, `interval_days integer default 0`, `repetitions integer`,
`due_at timestamptz`, `last_reviewed_at`, `times_correct`, `times_incorrect`,
`source_session_id uuid null`, timestamps. Unique `(user_id, item_id)`; index `(user_id, due_at)`.

### `exam_attempts`

`id`, `user_id`, `session_id → learning_sessions`, `exam_code text` (e.g. `delf_b1`),
`level cefr_level`, `definition_version text`, `scenario_key text`,
`status exam_attempt_status`, `current_stage_key text null`, `stage_timings jsonb`,
`started_at`, `completed_at`, timestamps. Index `(user_id, created_at desc)`.

### `exam_evaluations` (1:1 with attempt)

`id`, `attempt_id unique`, `user_id`, `rubric_version text`, `total_score numeric(5,2) null`,
`max_score numeric(5,2)`, `criteria jsonb` (`storedCriteriaSchema`: `[{ key, label,
officialLabel, stageKey, status (rated | insufficient_evidence | not_assessable |
not_reached), levelIndex, levelLabel, points | null, maxPoints | null, justification,
evidence[] }]`), `strengths text[]`, `weaknesses text[]`, `recommendations text[]`,
`analysis_model text` (`none` when there was too little speech to call a model),
`rubric_version` (`<rubric version>/<engine version>`), `created_at`.
`total_score` is null unless every criterion was rated with points.
`exam_attempts.stage_timings` entries: `{ stageKey, startedAt, endedAt, fromSequence? }`
(`fromSequence` = transcript position when the task began, used to segment evaluation).

### `rate_limits` (infrastructure)

`bucket text`, `subject uuid`, `window_start timestamptz`, `count integer`;
PK `(bucket, subject, window_start)`. RLS on, no policies, no grants.
Only reachable through `consume_rate_limit(p_bucket text, p_limit int, p_window_seconds int)`
(security definer, keys derived from `auth.uid()` inside the function so callers
cannot spend another user's budget). Rows expire via periodic cleanup.

### `admin_audit_log`

`id`, `actor_id → profiles on delete set null`, `action admin_action`
(user_viewed, user_blocked, user_unblocked, user_deleted, material_published,
material_unpublished), `target_user_id uuid` (no FK — survives account deletion),
`target_material_id → learning_materials on delete set null`, `details jsonb`,
`created_at default clock_timestamp()`. RLS: select for admins only; writes only through
the audited functions.

## Functions

| Function                                                                                                                                                                                                                  | Purpose                                                                                                                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `set_updated_at()`                                                                                                                                                                                                        | trigger for `updated_at`                                                                                                                                                                                            |
| `handle_new_user()`                                                                                                                                                                                                       | create `profiles` + `user_preferences` on sign-up                                                                                                                                                                   |
| `consume_rate_limit(bucket, limit, window)`                                                                                                                                                                               | atomic fixed-window counter, returns `{ allowed, remaining, reset_at }`                                                                                                                                             |
| `get_dashboard_stats()`                                                                                                                                                                                                   | security invoker: streak (user timezone), total speaking seconds, completed lessons                                                                                                                                 |
| `purge_expired_user_data()`                                                                                                                                                                                               | retention: deletes **transcripts** (`conversation_messages`) older than `data_retention_days` plus stale rate-limit windows; service role only; run daily by pg_cron once `schedule_retention_purge()` has been run |
| `is_valid_timezone(tz)`                                                                                                                                                                                                   | validates `profiles.timezone`                                                                                                                                                                                       |
| `complete_onboarding(levels, objective, intensity, difficulty, style, weekly minutes, exam date?)`                                                                                                                        | security invoker: atomically updates profile + preferences, replaces the active goal                                                                                                                                |
| `delete_my_learning_data()`                                                                                                                                                                                               | security invoker: deletes the caller's sessions (cascading), vocabulary progress and own vocabulary items; keeps account and profile                                                                                |
| `ensure_conversation(session_id, stage_key?)`                                                                                                                                                                             | security invoker (Day 8): returns the caller's conversation for a session/stage, creating it once (`on conflict do nothing`); `P0002` for sessions that are not the caller's                                        |
| `is_admin()`                                                                                                                                                                                                              | security definer: `auth.users.raw_app_meta_data ->> 'role' = 'admin'` for the caller, read fresh on every call                                                                                                      |
| `admin_overview()`, `admin_list_users(search, filter, limit, offset)`, `admin_get_user(id)`, `admin_list_materials()`, `admin_set_material_published(id, published)`, `admin_list_audit(limit)`, `admin_record_action(…)` | security definer, refuse non-admins (42501); metadata and aggregates only; views and changes are written to `admin_audit_log`                                                                                       |

## Relationships

```
auth.users 1─1 profiles
auth.users 1─1 user_preferences
auth.users 1─* learning_goals
auth.users 1─* learning_sessions *─1 learning_materials
learning_sessions 1─* conversations 1─* conversation_messages
learning_sessions 1─1 speech_analytics
learning_sessions 1─1 session_reports
learning_sessions 1─* grammar_errors *─1 conversation_messages (optional)
learning_sessions 1─0..1 exam_attempts 1─1 exam_evaluations
vocabulary_items 1─* vocabulary_progress *─1 auth.users
```

## Running the database locally

| With Docker (official)                                                           | Without Docker (sandbox / CI)                             |
| -------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `npx supabase start`                                                             | `npm run db:start` (throwaway PostgreSQL 16 in `.local/`) |
| `npx supabase db reset`                                                          | `npm run db:reset` (shim + migrations + seed)             |
| `npx supabase test db`                                                           | `npm run test:db` (pgTAP via `pg_prove`)                  |
| `npx supabase gen types typescript --local > src/lib/supabase/database.types.ts` | `npm run db:types`                                        |

The no-Docker path applies `scripts/db/supabase-shim.sql` first: a minimal stand-in for
Supabase's `auth` schema, `auth.uid()` and API roles. It is never applied to a real
project. Hosted Supabase runs PostgreSQL 17 (`supabase/config.jsonc`); the SQL uses
nothing version-specific.

Seed content is authored as typed TypeScript in `src/content/` (validated by Zod in
`src/domain/materials.ts`) and compiled to `supabase/seed.sql` with
`npm run db:seed:generate`; a unit test fails if the two drift apart.

## Policy test matrix (Day 3) — implemented in `supabase/tests/02_rls_isolation.sql`

For every user-owned table, with two users A and B:
A can `select/insert/update/delete` own rows · A cannot `select` B's rows (0 rows) ·
A cannot `insert` a row with `user_id = B` (violates policy) · A cannot `update` a row to
`user_id = B` · anon sees nothing · catalogue tables are read-only to A.

## Retention schedule (Day 20)

`schedule_retention_purge()` (operator/service role only) unschedules any previous
`purge-expired-user-data` job and schedules `select public.purge_expired_user_data()` daily
at 03:17 UTC with `cron.schedule(job_name, schedule, command)`. Without pg_cron it raises
`feature_not_supported` with instructions instead of pretending. Migration
`20261129100300` enables pg_cron where the server offers it and then schedules the purge.
Servers without it, such as the local test cluster, only get a notice.

- Verified, from official docs:
  - the pg_cron API (`cron.schedule(job_name text, schedule text, command text)`,
    `cron.unschedule(job_id bigint)`) from the pg_cron README
    (github.com/citusdata/pg_cron, read 2026-11-29);
  - the enablement SQL (`create extension pg_cron with schema pg_catalog;` plus grants on
    schema `cron` to `postgres`) from Supabase's Cron → Install guide, via the Supabase
    docs search, 2026-11-29.
- Verified locally: pgTAP `08_retention_schedule.sql` covers grants and the refusal
  without pg_cron.
- **Verified on the hosted project** (`dvndyxefcfxmfgzjnbrb`, 2026-11-29): `cron.job` lists
  `purge-expired-user-data`, `17 3 * * *`, active, run as `postgres`.

## Hosted project (2026-11-29)

Set up through the Supabase plugin:

- 11 migrations, applied in order. Their history versions were realigned to the file
  timestamps, so `supabase db push` treats them as applied.
- The seed.

Verification:

- **Schema fingerprint**: the hosted database matches the local, pgTAP-tested one exactly.
  This covers md5 over columns, constraints, indexes, policies, function definitions,
  triggers, table grants, function EXECUTE for `anon`/`authenticated`, and enums.
- **Content checksums**: 36 materials and 48 words match.
- **Live Data API**: `anon` gets `permission denied` on `learning_materials`.

Security advisor:

- `rate_limits` has RLS but no policies. This is intentional (function access only).
- SECURITY DEFINER functions are callable by `authenticated`:
  - the admin functions and `is_admin` are intentional: they refuse non-admins in their
    first statement, and this is pgTAP-tested;
  - `consume_rate_limit` was hardened by migration `20261129100400`.

Performance advisor: unused indexes only, which is expected on an empty database.
