# Implementation Roadmap — 20 segments ("days")

The MVP is built in **20 sequential segments**. Each segment is a self-contained
milestone that ends with green checks (`npm run check` + `npm run build`), updated
docs and an honest status note. A segment is only marked ✅ when its acceptance
checks pass; partial work stays 🟡 with the remaining items listed.

Legend: ✅ done · 🟡 in progress / partial · ⬜ not started · ⛔ blocked (reason given)

> **Vertical slice target:** by the end of **Day 9** a user can register → enter the
> classroom → speak to the AI → hear a reply → finish → read a learning report.

---

## Progress checklist

| Day | Segment                                           | Phase              | Status |
| --: | ------------------------------------------------- | ------------------ | :----: |
|   1 | Architecture, tooling & design system foundation  | 1 · Foundation     |   ✅   |
|   2 | Marketing landing page                            | 1 · Foundation     |   ✅   |
|   3 | Database schema, RLS, migrations & seed           | 1 · Foundation     |   ✅   |
|   4 | Authentication & protected app shell              | 1 · Foundation     |   ✅   |
|   5 | Onboarding, settings/privacy & dashboard v1       | 1 · Foundation     |   ✅   |
|  5b | Admin console (super admin)                       | 1 · Foundation     |   ✅   |
|   6 | Conversation engine core + session API            | 2 · Realtime AI    |   ✅   |
|   7 | Realtime transport (ephemeral key + WebRTC)       | 2 · Realtime AI    |   ✅   |
|   8 | Classroom vertical slice (talk, transcript, save) | 2 · Realtime AI    |   ✅   |
|   9 | Pause detection, controls & learning report v1    | 2 · Realtime AI    |   ✅   |
|  10 | Premium classroom UI, camera & mobile             | 3 · Classroom      |   ✅   |
|  11 | Avatar abstraction, fallback teacher & Simli      | 3 · Classroom      |   ✅   |
|  12 | Exam content architecture & Exam Center           | 4 · DELF engine    |   🟡   |
|  13 | Exam runner — DELF B1 end-to-end                  | 4 · DELF engine    |   ✅   |
|  14 | Exam evaluation & official-rubric report          | 4 · DELF engine    |   ✅   |
|  15 | Remaining levels (A1, A2, B2, C1, C2)             | 4 · DELF engine    |   ✅   |
|  16 | Language analysis & weakness tracker              | 5 · Intelligence   |   ✅   |
|  17 | Speech analytics, pronunciation & progress charts | 5 · Intelligence   |   ✅   |
|  18 | Computer vision (MediaPipe, local, opt-in)        | 5 · Intelligence   |   ✅   |
|  19 | Learning Center modules                           | 6 · Learn & launch |   ✅   |
|  20 | QA, security audit & launch readiness             | 6 · Learn & launch |   🟡   |

---

## Phase 1 — Foundation

### Day 1 — Architecture, tooling & design system ✅

- Repository analysis (empty repo: README only) and stack decision.
- Next.js 16.4 App Router + TypeScript strict + Tailwind 4 + Cache Components.
- Tooling: ESLint (flat config), Prettier (+ Tailwind plugin), Vitest 5 + Testing Library.
- Typed environment layer (`src/lib/env`) with honest integration status; `.env.example`.
- Design system: OKLCH tokens (light + dark), Fraunces/Geist/Geist Mono type scale,
  elevation, motion; shadcn-format primitives (Button, Card, Input, Textarea, Label,
  Badge, Alert, Dialog, Tooltip, Toaster, Progress, Separator, Skeleton, Spinner);
  Empty/Error/Loading states; brand mark.
- Internal `/design-system` showcase (development only).
- Documentation set in `docs/` and root `CLAUDE.md`.
- **Acceptance:** typecheck, lint, unit tests and production build pass. ✅

### Day 2 — Marketing landing page ✅

- Route group `(marketing)` with sticky header (desktop nav ≥ 1024px, accessible
  disclosure menu below), footer with non-affiliation notice, skip link.
- Sections: hero (headline, CTAs, captioned product preview), introduction, how it
  works, **scripted classroom demo** (labelled "Scripted demo — not a live AI session";
  play/pause/restart/subtitles; reduced-motion shows the full conversation), learning
  features + teacher modes, DELF/DALF preparation (six levels, timer preview,
  disclaimer), progress tracking (labelled "Example data"), pricing (early-access
  note: paid plans not on sale), FAQ (accordion), final CTA.
- `/privacy` and `/terms` in plain language, consistent with the architecture.
- Branded 404; internal `/setup` (integration status) and `/design-system` hidden in
  production unless `ENABLE_INTERNAL_TOOLS=true` at build time.
- Scroll reveals use CSS scroll-driven animations (no JS, no hydration mismatch);
  reduced-motion preference read with a hydration-safe `useSyncExternalStore` hook.
- Verified: 34 unit/component tests; screenshots at 1440 / 768 / 390 px with no
  horizontal scroll and no console errors; production build serves all pages static.
- Known interim state: `/sign-up` and `/sign-in` CTAs resolve to the branded 404
  until Day 4 implements authentication.

### Day 3 — Database schema, RLS, migrations & seed ✅

- `supabase/config.jsonc` (CLI 3.4 `supabase init`): site URL, auth callback redirect
  URLs, 8-character passwords with letters + digits, email confirmation on.
- Three migrations: 13 enums, 15 tables, composite same-owner foreign keys, indexes on
  every foreign key, `updated_at` triggers; RLS on every table with explicit grants;
  sign-up provisioning, rate limiting, dashboard statistics (streak in the learner's
  time zone) and retention purge functions.
- Seed: 18 speaking topics (3 per level), 6 grammar lessons with exercises, 48
  vocabulary items — typed in `src/content`, validated by Zod, compiled to SQL.
- `src/lib/supabase/database.types.ts` generated from the migrated schema.
- Verified: **91 pgTAP assertions** (schema guarantees, cross-user isolation incl.
  forged writes, consent enforcement, cascade deletion, functions) and 52 unit tests
  (seed validity + sync, enum sync with `src/domain`, type-level client contract).

### Day 4 — Authentication & protected app shell ✅

- `@supabase/ssr` clients: browser, server (per request), proxy (`updateSession` with the
  library's `getAll`/`setAll` + no-cache headers), admin (secret key, server-only).
- `src/proxy.ts`: session refresh + optimistic redirects; open-redirect-safe `?next=`.
- Data Access Layer (`src/server/auth/session.ts`): `getClaims()`-verified user,
  `connection()` so time-dependent token checks never run during prerendering.
- Flows: sign up (profile metadata, time zone, plan), sign in, sign out, forgot
  password (no account enumeration), reset password (recovery session gate),
  `/auth/callback` (PKCE) and `/auth/confirm` (token hash) routes; Zod validation and
  safe error mapping; "not configured" notice instead of a non-working form.
- Authenticated shell: sidebar (desktop), top bar + nav (mobile), Suspense-streamed
  user menu with sign-out; interim dashboard reading the real profile.
- Verified: 93 unit/component tests (schemas, error mapping, actions with a mocked
  client, redirect rules, aria wiring, not-configured page) and **16 Playwright E2E
  tests** (desktop + mobile) against the real app with an in-memory Supabase Auth
  stand-in: registration, duplicate email, login, wrong password, return path,
  sign-out, password reset, expired link, open-redirect refusal.
- Interim: sign-up continues to `/onboarding`, which ships on Day 5.

### Day 5 — Onboarding, settings/privacy & dashboard v1 ✅

- Onboarding wizard (6 questions + review with "Edit"): current level with CEFR
  "can do" descriptions, target level (never below current, next level suggested),
  objective (+ optional exam date, DELF/DALF family hint), intensity, main difficulty,
  conversation style. Saved atomically by `complete_onboarding()`; the dashboard and
  future learning pages are gated by `requireOnboardedLearner()`. Sign-out available.
- Settings: learning profile, classroom defaults (teacher mode, explanation language,
  speed, subtitles, pause thresholds), privacy (transcript storage, camera observations,
  automatic transcript deletion), name, delete learning data, delete account (secret
  key; honest notice when not configured) — destructive actions require typing DELETE.
- Dashboard v1 on real queries: level, streak, speaking time, completed lessons/exams,
  weekly goal, deterministic next-lesson recommender (recurring mistakes → grammar
  difficulty → level topics → stretch), recent sessions, recurring mistakes,
  performance placeholder; quick actions labelled "Coming soon" until they ship.
- Placement conversation: deferred to Day 9 (needs the live AI teacher); onboarding
  uses self-assessment with can-do statements meanwhile.
- Verified: 108 pgTAP assertions, 126 unit tests, 24 Playwright E2E (desktop + mobile)
  including full onboarding, settings persistence, data and account deletion.

### Day 5b — Admin console (super admin) ✅

Requested by the product owner on Day 4: see and control registrations from inside
the app.

- Role: `app_metadata.role = "admin"` (settable only with SQL / the secret key).
  `is_admin()` reads `auth.users` on every call, so revocation is immediate; the proxy
  answers **404** on `/admin` to everyone without the role claim (signed-out included).
- Database: `admin_audit_log` (RLS: admins read; written only by audited functions) and
  SECURITY DEFINER admin functions that refuse non-admins: overview, user list (search
  with escaped wildcards, filters, paging), user detail (metadata only, logged as
  `user_viewed`), materials list, publish/unpublish, audit listing.
- UI: overview (8 stat tiles + sign-ups-per-day chart), users (search, filters,
  pagination, status badges), user detail (account, learning profile, sessions,
  privacy flags; block/unblock and delete with typed confirmation; self-protection),
  content (publish switches), audit log. "Admin console" link in the account menu for
  admins only. Privacy page discloses what admins can and cannot see.
- Not in scope (no billing yet): changing a learner's plan.
- Found and fixed while testing: `usePathname()` navs must sit inside `<Suspense>` on
  dynamic routes; mutations now call `refresh()` so routes kept alive by `<Activity>`
  never show stale data; toasts move to the top on phones so they never cover actions.
- Verified: **135 pgTAP assertions** (incl. 27 admin: refusal for learners, literal
  search, no transcript leakage, audit on view/publish, immediate revocation),
  139 unit tests, **30 Playwright E2E** (desktop + mobile) incl. 404 for non-admins and
  the full block → suspended sign-in → unblock → delete → audit flow.

## Phase 2 — Realtime AI & vertical slice

### Day 6 — Conversation engine core + session API ✅

- Pure TypeScript engine (`src/ai/conversation`): CEFR level profiles (speed, sentence
  length, vocabulary, grammar scope, correction style, elaboration threshold — monotonic
  by level), teacher persona, friendly / strict / examiner policies, activities (speaking
  topic, grammar-focused practice, free practice, placement), instruction composer,
  provider-independent `SessionPlan` (speed, semantic-VAD eagerness, pause thresholds,
  transcription keywords, engine version) and in-session control instructions.
- Prompt-injection safety for learner-provided text (sanitised, quoted as data).
- Context builder from the database: profile, goal, preferences, recurring mistakes
  (30 days), previous report summary, catalogue material.
- Session API: `POST /api/sessions`, `/api/sessions/:id/start|complete|abandon` —
  same-origin (CSRF) check, Zod validation, error envelope, onboarding gate,
  Postgres rate limit (30 sessions/hour), state machine with idempotent transitions,
  optimistic-concurrency guard and server-computed durations (capped at 3 h).
- Verified: 196 unit tests (35 engine incl. 18 level × mode combinations and a
  reviewed snapshot; service tests with a fake client; route tests for 201/400/401/
  403/404/409/429/500/503).

### Day 7 — Realtime transport ✅

- Re-verified every provider fact used by the transport in the official SDK source and
  types (`openai@7.65.0`; docs hosts still blocked) — see AI_SYSTEM.md §1. Field names
  are enforced at compile time (SDK-typed request mapping, SDK ↔ Zod event
  compatibility assertion, `satisfies RealtimeServerEvent[]` fixtures).
- `POST /api/realtime/client-secret`: same-origin, authenticated, own session in
  `created`/`active` only, `requireOpenAI()` before the rate limit (503 naming
  `OPENAI_API_KEY`), 20/hour limit, instructions composed and locked server-side,
  120 s TTL secret; SDK errors mapped to 429/503/502 without leaking provider bodies.
- Browser transport (`src/lib/realtime`): Zod-parsed server events, pure transcript
  reducer (partial → final, interrupted teacher turns, failed transcriptions), ASR
  confidence from logprobs (low-confidence spans, split UTF-8 safe), WebRTC
  `RealtimeConnection` (SDP exchange identical to the SDK's `calls.create`,
  `oai-events`, timeout, typed failures), and `RealtimeSessionController`
  (`idle → requesting_microphone → connecting → live ⇄ reconnecting → ended / failed`,
  bounded reconnect with history replay, mute, interrupt, steering notes, microphone
  always released by `end()`).
- Microphone permission UX: Settings → "Microphone check" (permission state, local
  level meter, blocked / no device / busy / insecure / unsupported guidance, nothing
  recorded).
- Verified: 282 unit tests (+86: mapping, service, route, parser, reducer, logprobs,
  microphone, credentials, connection, controller, component); **40 Playwright E2E**
  (desktop + mobile) incl. the fake-microphone check with track release, a stubbed
  `NotAllowedError`, the honest 503 from the real route, and the real
  `RealtimeConnection` running in Chromium's WebRTC stack against a local loopback
  peer (SDP request shape, data channel, events, remote audio, teardown, SDP 401).
- **Not verified here:** a live OpenAI call (no key, host blocked) — first live run is
  the Day 8 acceptance on a machine with network access.

### Day 8 — Classroom vertical slice ✅

- Start from the dashboard: "Start lesson" (recommended material) and "Practice speaking"
  (free practice) create the session with a Server Action, which refuses when
  `OPENAI_API_KEY` is missing (the button is disabled and says why). Active sessions get
  a "Resume" link in Recent sessions.
- `/classroom/[sessionId]` (focused shell, no sidebar): ownership check, explicit
  not-configured state, pre-join (privacy and transcript notes, microphone test link),
  connecting states, live stage (illustrated teacher labelled as such, speaking/listening
  status, mute, interrupt, transcript toggle, end), reconnecting banner, failure cards by
  cause, "You left the lesson → Rejoin / Finish", lesson summary.
- Live transcript: finished turns in a polite `log` region, streaming turns shown
  outside it, interrupted teacher turns labelled, failed transcriptions stated, words
  the ASR was unsure about underlined with "(not heard clearly)" for screen readers.
- Persistence: migration `20261128100500_classroom.sql` (unique conversation per
  session/stage, `ensure_conversation()`), `POST /api/sessions/:id/messages`
  (same-origin, Zod, 50 per batch, active/completed sessions only, rate-limited,
  idempotent upsert keyed by provider item id) and a client `TranscriptSync` (debounced,
  serial, bounded retries, flush on end/leave). Transcripts off ⇒ nothing is sent.
- Media safety: leaving the route (hidden by `<Activity>`), closing the tab or ending the
  lesson always stops the microphone and the connection.
- Verified: **147 pgTAP assertions** (+12: one conversation per session, idempotent
  upsert, other learners refused, storage-off inserts and updates refused); **328 unit
  tests** (+46); **48 Playwright E2E** (desktop + mobile) incl. the full lesson in real
  Chromium WebRTC against a local provider stand-in (dashboard → join → transcript →
  saved → end → completed with stored rows), transcripts off, drop → reconnect with
  replayed history, leave → microphone released → rejoin.
- Found and fixed while testing: `refresh()` after finishing re-rendered the page into a
  different component and lost the summary (ended sessions now render inside the same
  client component); an admin E2E assertion that hidden `<Activity>` copies could break.
- **Not verified here:** a real conversation with OpenAI (no key, host blocked). That is
  the first thing to run with a key: `npm run dev`, start a lesson, speak.

### Day 9 — Pause detection, controls & learning report v1 ✅ 🎯 vertical slice

- Pause monitor (`src/ai/analysis/pause-monitor.ts`, pure): silence measured from VAD and
  playback events only; one gentle nudge after `pause_nudge_seconds`, one offer of help
  after `pause_help_seconds`, never while the teacher speaks or a reply is generated,
  natural pauses inside an answer only measured; the teacher's reply to a nudge does not
  restart the silence. Examiner mode uses neutral phrases only.
- Controls: Repeat, Slower (`session.update` speed, floor 0.6), Explain (not in examiner
  mode), manual Interrupt, transcript toggle — all through engine-composed system notes.
- Speech analytics (speaking time, words, rate, long pauses, response latency, nudges)
  stored in `speech_analytics` when the lesson ends.
- Evaluation engine v1 (`src/ai/evaluation/learning-feedback.ts`, pure + reviewed prompt
  snapshot) and `POST /api/sessions/:id/evaluate`: Responses API structured output
  (`store: false`), level-relative bands for five dimensions, pronunciation explicitly
  "not assessed", validation before storage (quotes must be the learner's own words,
  ratings without evidence become "not enough to judge", misheard or invented
  corrections dropped, unknown rule keys normalised), honest empty report below 15
  words, written with the secret key to `session_reports` + `grammar_errors`,
  idempotent, rate-limited. Transcripts off → turns sent once, no quotes stored.
- Report page `/reports/[id]` (loading, empty, error states, disclaimer), "See your
  report" after the lesson, "Report" links in Recent sessions; recurring mistakes now
  feed the dashboard's "To improve" card and the recommender.
- Verified: **372 unit tests** (+44), 147 pgTAP
  assertions, **52 Playwright E2E** (desktop + mobile) incl. the full journey to a
  validated report through local OpenAI stand-ins, controls reaching the provider in
  real WebRTC, and an automatic nudge after 8 s of silence.
- **Not verified here:** live OpenAI realtime and feedback calls (no key, host blocked);
  the analysis model `gpt-5.5` was taken from the SDK's model list and must be checked
  against the live models list. The 0.5 ASR-confidence threshold is still uncalibrated.

## Phase 3 — Virtual classroom

### Day 10 — Premium classroom UI, camera & mobile ✅

- Layout: teacher stage (left: portrait, status, on-stage subtitles, camera self-view),
  tabbed panel (right: Transcript | Assistant, transcript kept mounted while hidden),
  control bar (bottom; sticky on phones): Mute, Camera, Repeat, Slower, Explain,
  Interrupt (while the teacher speaks), Subtitles, shortcuts help, End lesson.
- Assistant panel (honest, live): your speaking time, talk share, words, answers, time
  to answer, long pauses; the lesson's "expressions to try", ticked when you use them
  (`src/ai/analysis/expressions.ts`); words not heard clearly (never mistakes). Live
  correction cards are deferred to Day 16 and the panel says so.
- Camera: optional local self-view (`useCamera`, `src/lib/media/camera.ts`), never added
  to the WebRTC connection, never uploaded or recorded; "Camera on · only you see it"
  indicator; instant off; voice continues; released on end, leave and hidden routes;
  blocked/missing/busy cameras explained.
- Mobile: stage on top, swipe between Transcript and Assistant, controls within reach.
  Keyboard: M, C, R, S, E, I, T, ? (ignored while typing or with modifiers).
- Accessibility: axe-core WCAG 2.1 A/AA checks in E2E on dashboard, pre-join, live
  classroom (camera on), assistant and report — found and fixed status-badge contrast
  (new `*-soft-foreground` tokens) and the transcript `log`/list semantics.
- Verified: **385 unit tests** (+13), **60 Playwright E2E** (desktop + mobile; 2 more are skipped by design: shortcuts on phones, swipe on desktop) incl.
  camera on/off with the provider receiving audio only, blocked camera with voice
  continuing, shortcuts, swipe and the accessibility audit.

### Day 11 — Avatar abstraction, 3D teacher & Simli ✅

- Owner decision (2026-11-29): a keyless animated 3D teacher by default plus Simli when
  configured; original character design only.
- Avatar abstraction (`src/lib/avatar/types.ts`, `TeacherAvatar`): the engine knows
  nothing about avatars; the controller exposes the teacher's remote stream and can mute
  its own playback when an avatar plays the voice. Fallback chain Simli → 3D →
  illustration, each labelled ("AI video avatar" / "Animated 3D teacher" / "Illustrated
  teacher") with a "not a real person" tooltip.
- 3D teacher (Three.js 0.187, lazy-loaded, disposed on leave): lip-sync from the voice's
  loudness, blinks, idle motion off with reduced motion, attentive tilt while you speak.
- Simli: `POST /api/avatar/session` (key stays on the server; token + ICE as the SDK does),
  browser adapter on `simli-client@3.2.0` (voice track streamed, `ClearBuffer()` on
  barge-in, own audio → our playback muted, 20 s start timeout → 3D fallback).
- Verified: **402 unit tests** (+17), **62 Playwright E2E** (desktop + mobile) incl. the 3D
  teacher rendering with WebGL in Chromium and its mouth following the provider's pulsing
  voice; the provider still receives audio only.
- **Not verified here:** a live Simli session (key + network needed); Tavus not implemented.

## Phase 4 — DELF/DALF engine

### Day 12 — Exam content architecture & Exam Center 🟡

- 🟡 Re-verify official FEI structures & grids: **still blocked** (`france-education-
international.fr` unreachable on 2026-11-29). Every definition and criterion is marked
  `unverified`; the schema refuses a "verified" exam with unverified criteria, and the UI
  shows a warning on every format page. This is the only open item of the segment.
- ✅ Versioned definitions (`src/exams/definitions/*.json`, v2026.11.1) validated by Zod
  at load (`src/exams/schema.ts`): stages with official names, timings, candidate brief,
  examiner policy (neutral prompts, role play, challenges), preparation, rubric with
  per-criterion performance levels and points, eliminatory mark. Integrity rules: unique
  keys, preparation/criteria reference real stages, points increase, criteria add up to
  the maximum. C2 is scored by **levels only** (points unknown — none invented).
- ✅ 12 original practice scenarios (A1×2, A2×2, B1×3, B2×2, C1×2, C2×1): questions,
  keyword cards, role plays, trigger documents, dossiers, a C2 audio script — every
  document labelled "Original practice text written for DELF AI Examiner".
- ✅ Exam Center `/exams` (level cards, "Your target", history with empty/error states)
  and `/exams/[code]` (stages, preparation, examiner behaviour, scoring table, verification
  notice); "Exams" in the nav and on the dashboard. Starting a simulation opens on Day 13.
- Verified: **423 unit tests** (+21), **64 Playwright E2E** incl. axe on both exam pages —
  which caught two real issues, fixed: link names losing a space at an `sr-only`
  boundary ("formatof"), and a non-focusable scrollable table on phones.

### Day 13 — Exam runner (DELF B1 end-to-end) ✅

- Pure exam engine (`src/ai/exam`): examiner instructions with a reviewed snapshot (neutral:
  no praise, corrections, hints or teaching; neutral silence phrases; repeat verbatim;
  role-play and documents from the scenario; tasks only change on a system note), stage
  start notes, end note, patient examiner plan (low eagerness, later neutral nudges);
  state machine briefing → preparation → tasks → finished with stage timings and a clock
  (preparation countdown, task min/max, progress).
- Server (`src/server/exam-sessions.ts`): start (B1 only, least-used scenario, examiner
  session + `exam_attempts`, rollback if the attempt fails), exam realtime plan branch in
  `mintRealtimeCredentials`, candidate-only material (`src/exams/candidate.ts` — the
  examiner's questions, hidden role and stance never reach the browser; scenarios are
  split from the client-safe catalogue), finish (completed / abandoned, timings, metrics).
- Runner `/exam/[sessionId]` (focused shell): briefing, preparation with the document and
  device-only notes, connection when ready, three timed tasks (auto-advance at max,
  "Finish this task" after min), role-play card / document per task, ask to repeat,
  subtitles, end early with confirmation, goodbye, summary; reload mid-exam closes the
  attempt honestly; exam sessions opened in `/classroom` redirect here.
- Verified: **448 unit tests** (+25), **70 Playwright E2E** incl. a full B1 run in real
  Chromium WebRTC with fast-forwarded time (manual and automatic advance, neutral notes,
  stored attempt and timings, microphone released), ending early, and axe on briefing,
  preparation and task screens. The dev-only Next.js indicator covered a button on phones
  in E2E; it is now disabled when `PLAYWRIGHT=1`.
- **Not verified here:** a real examiner conversation with OpenAI (key + network).

### Day 14 — Exam evaluation & report ✅

- Task-segmented transcripts: each stage timing records `fromSequence` (the transcript
  position when the task began); `segmentByStage()` assigns every turn to its task.
- Pure exam evaluator (`src/ai/exam/evaluation.ts`, `EXAM_FEEDBACK_ENGINE_VERSION`,
  reviewed snapshot): the model only picks a level index per criterion of the
  definition, with quotes; points always come from the rubric grid. Validation keeps a
  rating only with clearly heard evidence from the right task; invented criteria,
  out-of-range levels, invented or misheard quotes → "not enough to judge"; tasks not
  reached / too little speech are marked; pronunciation is always "not assessed";
  levels-only rubrics (C2) never get points. `total_score` is null unless every
  criterion is rated, so the UI shows a **labelled partial estimate** instead.
- Quote helpers shared with lesson feedback (`src/ai/evaluation/quotes.ts`).
- Service `evaluateExam` (`src/server/exam-evaluation.ts`), dispatched by
  `POST /api/sessions/:id/evaluate` for exam sessions: completed attempts only,
  idempotent, 503 naming the variable before the rate limit, transcripts off → turns
  (with positions) from the request, used once; written with the secret-key client.
- Exam report on `/reports/[sessionId]`: disclaimer, verification notice, estimate card,
  one card per criterion (level, points, justification, quotes), strengths, weaknesses,
  recommendations, task timings. The runner requests the rating on finish and links to
  it; a reopened finished simulation links to its report; the Exam Center history shows
  the estimate and links to each report.
- Verified: **475 unit tests** (+27), **72 Playwright E2E** (+2; 2 skipped by design) incl. a full B1 run where
  the candidate speaks in each task: the analysis request is segmented by task, an
  invented quote and the pronunciation rating are dropped, the stored row has no total,
  the report shows "12 / 17" as a partial estimate (axe clean), history and links work.
- **Not verified here:** a live rating by the OpenAI analysis model (key + network).

### Day 15 — Remaining levels ✅

- All six levels open in the same runner (`RUNNABLE_EXAMS` = every exam code); the
  briefing names the tasks each preparation is for; tasks prepared without their own
  document (B2 debate, C1 discussion, C2 development) show their brief during
  preparation.
- DALF C2 listening: `preparation.listenings` in the definition (C2 = 2, definition
  `2026.11.2`), a `listening` phase in the pure machine (`finishListening`), and the
  audio document read by OpenAI text-to-speech from the original script, server-side
  (AI_SYSTEM §4.2). Audio only reaches the browser, once per session; notes taken while
  listening carry over to preparation.
- Verified: **483 unit tests** (+8), **82 Playwright E2E** (+10; 2 skipped by design) incl. a full DELF A1 run
  (automatic advance through three tasks, unrated report without a model call), A2/B2/C1
  from briefing to task 1 with their material, and C2 heard twice through the TTS
  stand-in (one synthesis, script never in the page, 409 once the test has started,
  axe on the listening screen). A double synthesis caused by development double-mounting
  was found by the E2E and fixed.
- **Not verified here:** live examiner sessions and live TTS (key + network); the
  real C2 recording is ~14 min, our practice scripts are shorter.

## Phase 5 — Intelligence

### Day 16 — Language analysis & weakness tracker ✅

- **Fix (pre-existing):** a learner turn without logprobs was loaded as "no unclear
  spans", so the lesson report could store a mistake from a turn whose recognition
  confidence was unknown. Now `null` spans = unknown; corrections require
  `isSafeToCorrect()` (clearly heard in a turn with known confidence); such turns stay
  quotable as evidence and are marked `[unverified]` for the model
  (`FEEDBACK_ENGINE_VERSION` 2026.11.2). The report E2E had asserted the wrong behaviour;
  its fixture now has synthetic logprobs and checks that the unknown turn yields no mistake.
- Live notes (`src/ai/analysis/turn-analysis.ts`, `POST /api/sessions/:id/analyze-turn`):
  each finished learner turn with known confidence and ≥ 4 words is analysed once (one
  request at a time, `reasoning: minimal`, `store: false`), at most two notes, confidence
  ≥ 0.7, clearly heard words only; never in exams; not stored (the validated report stays
  the record). The assistant tab shows them with a count, and says how many turns were
  not checked for lack of confidence. Rate limit `turnAnalysis` 240/h.
- Weakness tracker (`src/domain/weaknesses.ts`): mistakes by rule over 90 days, last two
  weeks vs the two before → keeps coming back / new / now and then / getting better /
  not seen recently, deduplicated examples linking to their report.
- `/mistakes` page (nav "Mistakes", dashboard quick action and "Review all" link):
  grouped sections, per-rule practice — the matching grammar lesson, or a **focused
  practice conversation** (`learning_sessions.focus_rule_key`, migration
  `20261129100000`, controlled-vocabulary keys only; engine `rule_practice` activity,
  `ENGINE_VERSION` conv-2026.11.2).
- Verified: **500 unit tests** (+17), **151 pgTAP** (+4), **88 Playwright E2E** (+6; 2 skipped by design) incl. live notes
  in real WebRTC (note shown, unclear-word note dropped, unverified turn never sent) and
  the tracker (grouping, trends, lesson + focused practice reaching the server-composed
  instructions, axe on empty and populated pages). Fixed a latent axe flake (audits ran
  before the streamed title) in three specs. The fourth nav item made the phone nav row
  16 px wider than the screen and broke taps in two specs; the row now fits at phone
  width and scrolls on its own on narrower screens (never the page).
- **Not verified here:** live analysis by the OpenAI model (key + network).

### Day 17 — Speech analytics, pronunciation & progress charts ✅

- Speech analytics were measured and stored since Day 9 (WPM, pauses, response latency,
  speaking time); Day 17 charts them.
- **Pronunciation (provider decision, AI_SYSTEM §4.3):** the realtime model's own
  listening, asked out of band on request — "How is my pronunciation?" in the
  Assistant tab (lessons only). Up to three observations on words the learner actually
  said, labelled "the teacher's impression from listening — not a measured score", not
  stored. A scored, phoneme-level service (e.g. Azure Pronunciation Assessment) would
  need raw audio on our server and a new provider; deferred, not faked.
- Controller: generic out-of-band text requests (`requestOutOfBand`, `conversation:
"none"`, `output_modalities: ["text"]`, `metadata.purpose`), routed away from the
  transcript, the active-response tracking and the pause monitor; refused while the
  teacher replies; 30 s timeout. Event schema extended with `conversation_id`,
  `metadata`, `output` (compile-time SDK contract kept).
- `/progress` (nav "Progress"): summary tiles, speaking time and mistakes per week
  (columns), pace, time to answer and speaking share with a 60 % aim (lines), skills
  across the last reports (table). Accessible `TrendChart`: single brand hue (validated
  in light and dark with the dataviz validator), one tab stop with arrow-key reading
  and a live region, hover tooltip, "Show as table" for every value. Dashboard
  "Performance" card shows the latest report's skills and links to Progress.
- Verified: **513 unit tests**, **94 Playwright E2E** (+6; 2 skipped by design) incl. pronunciation impressions in real
  WebRTC (out-of-band request shape, invented word dropped, transcript unchanged) and the
  progress page from seeded synthetic data (tiles, keyboard reading, table view, skills,
  dashboard card, axe). Screenshot review found and fixed duplicate integer ticks,
  colliding x labels and an overlapping target label.
- **Not verified here:** how well the live realtime model judges pronunciation (key +
  network). The app has no system-wide dark mode (opt-in `.dark` only); charts render
  correctly under it.

### Day 18 — Computer vision ✅

- `@mediapipe/tasks-vision@1.2.3` Face Landmarker (CPU) in a Web Worker; API verified in
  its `vision.d.ts`. Assets served from our origin: `scripts/vendor-mediapipe.mjs` (run by
  `predev`/`prebuild` and the E2E web server) copies the Wasm runtime from `node_modules`
  and downloads the model once, verified against a pinned SHA-256; a missing model shows
  "not available on this deployment", never a fake.
- Pure layer (`src/ai/analysis/vision.ts`, schema in `src/domain/vision.ts`): geometry
  only — face in frame, partly out, approximate head turn (nose vs face box) and gaze
  (irises vs eye corners), lip movement while speaking. No blendshapes, no
  expressions; neutral sentences only (tested against emotion/attention words).
- Classroom: runs only with the "Camera observations" consent and the camera on, in
  lessons (never exams); 2 samples/s as ImageBitmaps to the worker, frames dropped while
  busy; visible indicator with an instant off switch; everything torn down on off/unmount.
- Storage: only aggregate percentages in `speech_analytics.vision_observations`, only
  for lessons and with consent (checked in `saveSpeechAnalytics` and by RLS); report card
  "Camera observations" with the neutral sentences.
- **Found and fixed:** MediaPipe sends usage logs to `odml.pa.googleapis.com` on its own.
  The worker now restricts its network to our origin (`restrictToOrigin`); the E2E
  asserts no off-origin request. Turbopack runs the worker as a classic worker, so the
  matching Wasm loader build is chosen at runtime (both are vendored).
- Verified: **522 unit tests** (+9), **98 Playwright E2E** (+4; 2 skipped by design; the vision spec also passed against `next build && next start`) incl. the real model running on
  Chromium's fake camera (synthetic pattern, no face → honest "outside the frame"), off
  switch, stored shares only, camera never sent to the provider, no consent → self-view only.
- **Not verified here:** accuracy on real faces (no face video in the sandbox); an app-wide
  Content-Security-Policy (`connect-src`): done on Day 20.

## Phase 6 — Learning Center & launch

### Day 19 — Learning Center ✅

- `/learn` hub (nav "Learn") with seven areas and the learner's level; `/learn/[area]` lists
  by level; `/learn/[area]/[slug]` per kind. All content is original, Zod-validated
  (`src/domain/materials.ts`) and seeded from `src/content/*` (new `pronunciation`
  material kind, migration `20261129100100`).
- **Speaking** (18 topics) → starts a lesson. **Grammar** (6 lessons): rule, examples,
  common mistakes, exercises checked on the device (`src/domain/answers.ts`: forgives
  typography, not accents), guided practice in conversation.
- **Vocabulary**: flashcards with SM-2 spaced repetition (`src/domain/srs.ts`), due cards
  first then up to 8 new words at the learner's level; each grade upserts the learner's
  own `vocabulary_progress` (RLS); "Again" returns within the session.
- **Listening** (3) and **Pronunciation** (3): model audio by server TTS of the original
  script, on request (`POST /api/learn/audio`, rate-limited, labelled AI voice); listening
  questions, then the transcript; pronunciation minimal pairs + **local recording**
  (MediaRecorder, in memory only, microphone released at stop).
- **Reading** (3): original texts, questions, glossary. **Writing** (3): editor with live
  word count and AI feedback (`src/ai/evaluation/writing-feedback.ts`): criteria of the
  task only, quotes and corrections must be the learner's words, word count measured
  locally, no grade, nothing stored (`POST /api/learn/writing`, rate-limited).
- Fixed during the day: the area and material pages awaited `params` outside `<Suspense>`
  (Cache Components prerender error); now read inside the suspended component.
- Verified: **539 unit tests** (+17), **151 pgTAP**, **108 Playwright E2E** (+10; 2 skipped by design) incl. one Learning
  Center flow per area on desktop and phone (grammar, reading 4/4, listening with TTS
  stand-in and transcript reveal, flashcards stored with SM-2 intervals, writing feedback
  validation, pronunciation recording never uploaded and microphone released, axe).
- **Not verified here:** live TTS and writing feedback (key + network).

### Day 20 — QA, security audit & launch readiness 🟡

- **Security headers + CSP** on every response (`src/lib/security/headers.ts` via
  `next.config.ts`):
  - `connect-src` is our origin + OpenAI's SDP endpoint only. The browser never talks to
    Supabase. Simli is added only when configured, and extra hosts only through the
    validated `CSP_CONNECT_SRC_EXTRA`.
  - Framing, plugins and foreign form targets are blocked.
  - HSTS is sent on HTTPS; Permissions-Policy allows camera and microphone for our origin
    only.
  - No nonces (incompatible with Cache Components shells, decision #100).
  - Zod runs `jitless` on the client, so there is no `eval` in production.
- **Every E2E test fails on a CSP violation** (auto fixture). The full suite also runs
  against `next build && next start`. The MediaPipe worker + Wasm, real WebRTC, TTS blobs
  and local recording all work under the production policy.
- **Security audit**:
  - RLS on all 16 tables; `anon` has no table grants and can execute no function.
  - Every write policy pins ownership in `WITH CHECK`.
  - The admin role lives in `app_metadata`, which learners can't write.
  - Every SECURITY DEFINER function has `search_path=''`.
  - Route Handlers and Server Actions are checked by a source-scanning guardrail test
    (origin → identity → body, rate limits before provider calls).
  - Secrets scan of the tree and git history: clean. `npm audit`: 0 vulnerabilities.
  - Production client bundle: no secret values, prompts or examiner material.
  - Known, accepted limitation: practice estimates are computed from transcripts the
    learner's own browser sends, so they can't prove a level. They are already labelled
    "not official".
- **Found and fixed**:
  - the retention purge was never scheduled → migration `20261129100200`
    (`schedule_retention_purge()`, pg_cron) plus a launch step;
  - three accessibility issues: role-less `aria-label` on loading skeletons, light
    `--success` text at 4.05:1, legal links marked by colour only;
  - the admin overview's title missed "Admin";
  - README env table said the secret key was only for deletion.
- **Scenario #12 in the browser** (`data-isolation.spec.ts`). **axe on every screen**:
  public, auth, 404, onboarding, settings and admin were added.
- **Performance** (production, phone, Slow-4G + 4× CPU, cold cache):
  - LCP 1.0–1.6 s on landing, sign-in, dashboard, learn, exams and classroom.
  - 229–280 KB compressed JS per screen.
  - Budgets: 2.5 s and 320 KB.
- **Launch docs**: `docs/DEPLOYMENT.md` covers Supabase, Vercel, environment variables, the
  CSP, smoke tests, limits, rollback and the launch checklist. CI workflow
  `.github/workflows/ci.yml` runs check, build, pgTAP, E2E in all engines and production
  E2E, on PRs and manual dispatch.
- Verified:
  - **592 unit tests** (+53);
  - **155 pgTAP** (+4);
  - **E2E: 122 passed on the production build and the full suite in dev** (desktop +
    Pixel 7), plus the performance run;
  - build green.
- **Remaining (why 🟡):**
  - Firefox / WebKit / iPhone projects are configured but **not run**: only Chromium is
    installed in the build sandbox. They run in CI.
  - ~~The pg_cron scheduling branch has not run~~ — resolved later the same day: the
    purge job is active on the hosted project (see the session log).
  - The first live provider runs (table below).

## Final feature status (2026-11-29)

"Local" means exercised end-to-end against the local stand-ins (Supabase Auth/PostgREST,
OpenAI Realtime/Responses/TTS); "live" means against the real hosted service.

| Feature                                                   | Built | Verified locally                                          | Live verified | Before launch                                |
| --------------------------------------------------------- | :---: | --------------------------------------------------------- | :-----------: | -------------------------------------------- |
| Landing, privacy, terms                                   |  ✅   | E2E + axe                                                 |       —       | legal review of privacy page                 |
| Sign-up / sign-in / reset, onboarding, settings, deletion |  ✅   | E2E (stand-in), pgTAP; live auth errors vs hosted project |      🟡       | custom SMTP, email templates, smoke test     |
| Admin console                                             |  ✅   | E2E + axe, pgTAP                                          |      ⬜       | promote the owner account                    |
| Voice classroom (Realtime over WebRTC), controls, pauses  |  ✅   | real Chromium WebRTC vs loopback peer, E2E                |      ⬜       | key + smoke test; barge-in tuning            |
| Gemini provider: Live voice (WebSocket), reports, TTS     |  ✅   | real Chromium vs protocol stand-in, `test:e2e:gemini`     |      ⬜       | `GEMINI_API_KEY` + smoke test; echo check    |
| Transcripts (opt-in) and retention                        |  ✅   | E2E, pgTAP                                                |      ✅       | — (purge job active on the hosted project)   |
| Learning reports, live notes, weakness tracker            |  ✅   | validation unit tests, E2E with synthetic output          |      ⬜       | review real model output quality             |
| 3D teacher (built-in)                                     |  ✅   | WebGL E2E (mouth follows the voice)                       |       —       | —                                            |
| Simli avatar                                              |  ✅   | unit tests with the SDK mocked                            |      ⬜       | key, LiveKit host in `CSP_CONNECT_SRC_EXTRA` |
| DELF/DALF A1–C2 simulations + exam reports                |  ✅   | E2E per level, evaluator unit tests                       |      ⬜       | **FEI grids re-verified** (Day 12 🟡)        |
| C2 audio document, Learning Center TTS                    |  ✅   | E2E with TTS stand-in                                     |      ⬜       | key + listen-through                         |
| Writing feedback                                          |  ✅   | validation unit tests, E2E                                |      ⬜       | review real model output                     |
| Pronunciation impressions, progress charts                |  ✅   | E2E                                                       |      ⬜       | —                                            |
| Camera observations — **removed 2026-12-01** (owner)      |  ✅   | removed; voice-only E2E                                   |      ⬜       | —                                            |
| Learning Center (7 areas, 50 tests × 3, SM-2)             |  ✅   | E2E per area + axe                                        |      ⬜       | —                                            |
| Security headers / CSP                                    |  ✅   | E2E in dev + production, unit tests                       |      ⬜       | `curl` check on the deployed URL             |
| Cross-browser (Firefox, WebKit, iPhone)                   |  ✅   | configured, **not run here**                              |      ⬜       | green CI run                                 |

---

## External blockers & verification debt

These are tracked so nothing is reported as done while unverified.

| Item                                                                                                | Needed by          | Status            | Resolution                                                                                                                                                                                                                                                                                     |
| --------------------------------------------------------------------------------------------------- | ------------------ | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OpenAI docs (`platform.openai.com`, `developers.openai.com`) unreachable from the build environment | Day 7              | worked around     | Day 7 facts verified in the `openai@7.65.0` SDK source/types and enforced at compile time (AI_SYSTEM.md §1). Re-read the live docs when reachable.                                                                                                                                             |
| `api.openai.com` unreachable from the build environment                                             | Day 8–9 live tests | ⛔ network policy | Live voice tests run on a developer machine / Vercel preview with a real key. Open questions: `gpt-transcribe` logprobs, manual-interrupt truncation.                                                                                                                                          |
| FEI website (`france-education-international.fr`) unreachable                                       | Day 12             | ⛔ network policy | Grid point values are marked UNVERIFIED in PRODUCT_REQUIREMENTS.md §7 until read from the official PDFs.                                                                                                                                                                                       |
| `ui.shadcn.com` registry unreachable                                                                | —                  | worked around     | Components are hand-written in shadcn format (`components.json` present).                                                                                                                                                                                                                      |
| Supabase project credentials                                                                        | Day 4–5            | partly done       | Project `dvndyxefcfxmfgzjnbrb` set up via the Supabase plugin (schema, seed, pg_cron; verified by fingerprint + checksums). Still needed: `SUPABASE_SECRET_KEY` in the deployment env, custom SMTP, auth URLs.                                                                                 |
| Hosting (Vercel)                                                                                    | Day 20             | partly done       | Project `ai-delf-assist` linked to GitHub (`main` = production, auto-deploy on push), https://ai-delf-assist.vercel.app, functions in Seoul (`icn1`) next to the database, public env set. Still needed: `SUPABASE_SECRET_KEY` and `OPENAI_API_KEY` (Sensitive) in Vercel, Supabase auth URLs. |
| Docker unavailable in the build environment                                                         | —                  | worked around     | Local PostgreSQL + `scripts/db/supabase-shim.sql`; the same pgTAP files run with `supabase test db`.                                                                                                                                                                                           |
| Firefox / WebKit browsers not installed in the build environment (only Chromium)                    | Day 20             | pending CI        | Projects configured (`npm run test:e2e:all-browsers`); `.github/workflows/ci.yml` installs and runs them on a PR or manual dispatch.                                                                                                                                                           |
| pg_cron on hosted Supabase                                                                          | Day 20 retention   | ✅ resolved       | Supabase docs read via the plugin; migration `20261129100300` enabled it; `cron.job` shows the purge job active.                                                                                                                                                                               |
| Simli's LiveKit host is assigned at runtime                                                         | Simli in prod      | pending staging   | Read the blocked host from the CSP report on staging, add it to `CSP_CONNECT_SRC_EXTRA`, redeploy (docs/DEPLOYMENT.md §5).                                                                                                                                                                     |
| Gemini Live WebSocket can't be opened from the build sandbox (proxy refuses WebSocket upgrades)     | Gemini voice       | pending live run  | Token mint, reports and TTS are HTTPS and testable here with a key; the voice path is verified in Chromium against a stand-in (`npm run test:e2e:gemini`). First real lesson + B1 simulation on https://ai-delf-assist.vercel.app after `GEMINI_API_KEY` is set.                               |

## Session log

| Day | Date       | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --: | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|   + | 2026-12-01 | Owner requests: (1) camera removed entirely — no self-view, no on-device analysis, `camera=()`, MediaPipe now only an offline dev tool; legacy columns written null/false. (2) Photoreal portrait teacher engine (WebGL warp of an AI-generated fictional portrait, lip-sync from the voice) — waiting for the owner's portrait; the 3D teacher stays the default until then. (3) 50 original practice tests each for reading, listening and writing (A1–C2), answer keys and writing model answers closed until opened, level jump links. Model answers never reach the AI. |
|   + | 2026-12-01 | Google Gemini added as a second AI provider (owner request: a working examiner without an OpenAI key). Live voice over a raw WebSocket with a locked ephemeral token, reports/exam ratings via structured output, C2 audio via Gemini TTS; free-tier data-use notice. Found that every page gated the teacher/examiner on `OPENAI_API_KEY` — now any configured provider. Verified in Chromium against a protocol stand-in; the WebSocket can't be opened from the sandbox (proxy), so the first live voice run is on Vercel.                                                |
|  20 | 2026-11-29 | Supabase connected via plugin: all migrations + seed applied to the hosted project and verified identical to the tested schema; pg_cron purge job live; advisor review hardened `consume_rate_limit`; live auth errors checked against real GoTrue (also mapped `email_address_not_authorized`).                                                                                                                                                                                                                                                                             |
|  20 | 2026-11-29 | CSP and security headers, enforced across the whole E2E suite in dev and production; security audit; scenario #12 in the browser; axe on every screen; performance budgets; deployment guide and CI. Found and fixed the unscheduled retention purge and three accessibility issues. Cross-browser and live provider runs pending.                                                                                                                                                                                                                                           |
|  19 | 2026-11-29 | Learning Center: seven areas with original content, SM-2 flashcards, TTS listening/pronunciation, local recording, validated writing feedback. Live provider runs pending a key.                                                                                                                                                                                                                                                                                                                                                                                             |
|  18 | 2026-11-29 | On-device camera observations with MediaPipe, consent-only, aggregate shares only. Found MediaPipe's own telemetry and blocked it in the worker.                                                                                                                                                                                                                                                                                                                                                                                                                             |
|  17 | 2026-11-29 | Progress charts from stored data and on-request pronunciation impressions from the realtime model (labelled, not stored, no score). Live judging quality pending a key.                                                                                                                                                                                                                                                                                                                                                                                                      |
|  16 | 2026-11-29 | Live notes and weakness tracker. Found and fixed a pre-existing gap: unknown-confidence turns could become stored mistakes. Live model runs pending a key.                                                                                                                                                                                                                                                                                                                                                                                                                   |
|  15 | 2026-11-29 | Every level runs; C2 listens to an AI-voiced original script twice before preparing. Live TTS and examiner runs pending a key.                                                                                                                                                                                                                                                                                                                                                                                                                                               |
|  14 | 2026-11-29 | Exam simulations rated against the grid with validated, task-specific evidence. No full score while pronunciation can't be assessed from text — partial estimates are labelled. Live model run pending a key.                                                                                                                                                                                                                                                                                                                                                                |
|  13 | 2026-11-29 | DELF B1 simulation runs end to end through the loopback provider with fast-forwarded timers. Examiner-only material kept server-side. Live run pending a key.                                                                                                                                                                                                                                                                                                                                                                                                                |
|  12 | 2026-11-29 | Exam definitions, original scenarios and Exam Center done; official FEI re-verification still blocked, so the segment stays 🟡 and every grid item is labelled unverified.                                                                                                                                                                                                                                                                                                                                                                                                   |
|  11 | 2026-11-29 | Animated 3D teacher (no key) with lip-sync verified in Chromium WebGL; Simli adapter implemented from the SDK, not yet run live. First character draft hid the eyes behind the hair — fixed after the screenshot review.                                                                                                                                                                                                                                                                                                                                                     |
|  10 | 2026-11-29 | Premium classroom with local camera self-view, assistant panel, shortcuts and swipe. axe-core audit added to E2E; two real accessibility issues fixed.                                                                                                                                                                                                                                                                                                                                                                                                                       |
|   9 | 2026-11-29 | Vertical slice complete through local stand-ins: lesson → controls → nudge → report. Owner chose a keyless 3D teacher plus Simli for Day 11. Live provider runs still pending.                                                                                                                                                                                                                                                                                                                                                                                               |
|   8 | 2026-11-28 | Classroom vertical slice complete; whole lesson exercised in real Chromium WebRTC against a local provider stand-in (no OpenAI calls). Live voice still needs a key on a networked machine.                                                                                                                                                                                                                                                                                                                                                                                  |
|   7 | 2026-11-28 | Realtime transport complete and exercised in real Chromium WebRTC (loopback peer). Live OpenAI call still pending (no key, host blocked). Corrected the progress table: Days 2 and 5b had been completed and committed but were still shown as ⬜.                                                                                                                                                                                                                                                                                                                           |
|   6 | 2026-11-28 | Conversation engine and session API complete. Live OpenAI calls start on Day 7 (blocked in this sandbox; needs a key and network access).                                                                                                                                                                                                                                                                                                                                                                                                                                    |
|  5b | 2026-11-28 | Admin console complete. Owner becomes admin with one SQL statement (README).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
|   5 | 2026-11-28 | Onboarding, settings and dashboard v1 complete. Product owner requested an admin console → added as Day 5b. Running a downloaded PostgREST binary was blocked by policy, so E2E data calls use the in-memory stand-in; DB behaviour stays covered by pgTAP.                                                                                                                                                                                                                                                                                                                  |
|   4 | 2026-11-28 | Auth complete. Fixed a Cache Components prerender error (time-dependent token check) with `connection()` in the DAL. Real Supabase email delivery still unverified (no project).                                                                                                                                                                                                                                                                                                                                                                                             |
|   3 | 2026-11-28 | Database complete; 91 pgTAP assertions pass on PostgreSQL 16 with the Supabase shim. Not yet applied to a hosted project (no credentials).                                                                                                                                                                                                                                                                                                                                                                                                                                   |
|   2 | 2026-11-28 | Landing page, privacy/terms, 404 complete. Fixed a hydration mismatch (reduced-motion) found during screenshot review. Legal pages need review by counsel and a legal entity/contact before public launch.                                                                                                                                                                                                                                                                                                                                                                   |
|   1 | 2026-11-28 | Foundation complete. Network policy blocks OpenAI, FEI and shadcn hosts; research recorded with UNVERIFIED markers.                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
