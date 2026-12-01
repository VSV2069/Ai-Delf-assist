# Testing Strategy

## Commands

| Command                         | What it runs                                                                                          |
| ------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `npm run typecheck`             | `next typegen` + `tsc --noEmit` (strict)                                                              |
| `npm run lint`                  | ESLint flat config (Next core-web-vitals + TypeScript), zero warnings                                 |
| `npm run test`                  | Vitest unit & component tests (jsdom)                                                                 |
| `npm run test:coverage`         | Same with V8 coverage                                                                                 |
| `npm run check`                 | typecheck → lint → test                                                                               |
| `npm run build`                 | Production build (must pass before a segment is marked done)                                          |
| `npm run test:e2e`              | Playwright E2E (desktop + mobile Chromium) against `next dev` and an in-memory Supabase Auth stand-in |
| `npm run test:e2e:prod`         | The same suite against `next build && next start` (production CSP) + performance budgets              |
| `npm run test:e2e:all-browsers` | Adds Firefox, WebKit and iPhone (WebKit) projects for the portable specs (CI installs them)           |
| `npm run test:e2e:gemini`       | The app with `AI_PROVIDER=gemini` against the Gemini stand-in; Live WebSocket via `routeWebSocket`    |
| `npm run test:db`               | pgTAP schema/RLS/function/admin tests on a throwaway Postgres (157 assertions)                        |

## Test layers

| Layer                      | Tool                                                                    | Scope                                                                                                                         | Location                                                        |
| -------------------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Unit                       | Vitest                                                                  | Pure logic: domain, AI engine (instruction composition, level profiles, pause monitor, scoring math), validators, env parsing | `src/**/*.test.ts` next to the code                             |
| Component                  | Vitest + Testing Library                                                | UI states (empty / error / loading), forms, permission prompts, classroom controls                                            | `src/**/*.test.tsx`                                             |
| Route / action integration | Vitest                                                                  | Route handlers & server actions with a mocked Supabase client and mocked `fetch` to OpenAI                                    | `tests/unit/api/**`                                             |
| Provider adapters          | Vitest                                                                  | Realtime event parsing/reducer against **recorded event fixtures**; avatar adapters against fakes                             | `src/lib/realtime/*.test.ts`, `tests/fixtures/realtime/*.jsonl` |
| Database policies          | SQL tests (pgTAP-style assertions) on local Postgres                    | RLS isolation, triggers, functions                                                                                            | `supabase/tests/*.sql`                                          |
| End-to-end                 | Playwright (Chromium desktop + Pixel 7; Firefox, WebKit, iPhone opt-in) | User journeys with fake media devices, under the real CSP                                                                     | `tests/e2e/**`                                                  |
| Guardrails                 | Vitest (source scan)                                                    | Route/Server Action conventions: origin check, identity, body order, rate limits                                              | `src/server/route-conventions.test.ts`                          |

## Principles

- Test behaviour, not implementation details; prefer accessible queries (`getByRole`).
- Provider calls are never made from unit tests. Live-provider checks are a separate,
  manually-triggered smoke suite that requires real keys (never in CI by default).
- No test is skipped or weakened to get green; a failing test blocks the segment.
- Every bug fix comes with a regression test.
- Realtime event fixtures (`tests/fixtures/realtime/conversation.ts`) are currently
  **synthetic** and typed `satisfies RealtimeServerEvent[]` against the official SDK, so a
  provider schema change fails the typecheck. Once a key is available, recorded sessions
  (with consent, no PII) will be added alongside them; synthetic fixtures stay labelled.

## Media in E2E

### Auth stand-in

`tests/e2e/mock-supabase.mjs` is an in-memory implementation of the Supabase Auth
(GoTrue) and PostgREST endpoints used by the auth flows, with response and error
shapes taken from `@supabase/auth-js`. It issues HS256 tokens, so `getClaims()`
verifies them through `GET /auth/v1/user`. It lets E2E tests cover cookies, the proxy,
server actions and the DAL without a hosted project. It is not a substitute for a
smoke test against a real Supabase project (email delivery, rate limits).

Chromium is launched with `--use-fake-ui-for-media-stream` and
`--use-fake-device-for-media-stream` (synthetic microphone/camera). Permission-denied
scenarios use a context without the `microphone`/`camera` permissions granted, or a
stubbed `navigator.mediaDevices.getUserMedia` that rejects with `NotAllowedError`.
The realtime endpoint is intercepted with `page.route()` to simulate connection
failures without contacting OpenAI.

### Classroom E2E with a provider stand-in

`tests/e2e/classroom.spec.ts` runs the whole lesson in Chromium (desktop + Pixel 7):
the dev server mints client secrets against the local OpenAI stand-in in
`tests/e2e/mock-supabase.mjs` (`OPENAI_API_KEY=sk-e2e-mock`,
`OPENAI_BASE_URL=http://127.0.0.1:54399/openai/v1`, set only in `playwright.config.ts`),
and `page.route()` intercepts the browser's SDP POST to `api.openai.com` and answers it
with an in-page loopback peer that streams the synthetic fixtures. Every other request
to `api.openai.com` is aborted. Covered: start from the dashboard → join → live
transcript (partial → final, uncertain word marked) → transcript saved → end → session
completed with stored rows; transcripts off (no request, no rows); connection drop →
reconnect with a fresh secret and replayed history; leaving mid-lesson releases the
microphone and offers to rejoin. The mock runs under `tsx` so its catalogue uses the
real seed content.

### Learning-feedback stand-in

The same mock answers `POST /openai/v1/responses` with the Responses API shape the SDK's
`responses.parse()` reads; the canned output (set per test with `/__feedback-output`)
deliberately contains an invented quote and an invented correction so the E2E proves
they are dropped before storage. `tests/e2e/report.spec.ts` also checks the controls
(repeat, slower) and an automatic nudge after 8 s of silence in real WebRTC.

### Exam-evaluation stand-in

`/openai/v1/responses` answers with `/__exam-output` when the structured-output format
name is `exam_evaluation`, and stores `exam_evaluations` only for secret-key requests.
`tests/e2e/exam-report.spec.ts` speaks one SYNTHETIC learner turn per task through
`__provider.emit()` and checks segmentation, the dropped invented quote and
pronunciation rating, the partial estimate, axe on the report and the history links.

### Live notes and mistakes

`/openai/v1/responses` answers `turn_analysis` requests with `/__turn-output` (default:
no issues) and logs them separately (`/__turn-requests`), so report assertions are
unaffected. `/__seed-mistakes` stores SYNTHETIC past mistakes for the tracker.
`tests/e2e/live-notes.spec.ts` and `tests/e2e/mistakes.spec.ts` cover them. Axe audits
wait for the streamed page title first (otherwise `document-title` flakes).

### Pronunciation and progress

The loopback provider answers out-of-band `response.create` (`conversation: "none"`) with
`response.created` + `response.done` carrying `outOfBandReply` text, and never treats it
as a spoken turn. `/__seed-progress` stores SYNTHETIC finished sessions with analytics and
reports. Specs: `pronunciation.spec.ts`, `progress.spec.ts`. The stand-in applies
PostgREST `order` and `limit` (needed by `.limit(1).maybeSingle()` queries).

### Learning Center

The stand-in serves every catalogue material from `src/content/*` and the vocabulary
catalogue, stores `vocabulary_progress` upserts, answers `writing_feedback` requests with
`/__writing-output`, and reuses the TTS stand-in for listening/pronunciation audio.
`tests/e2e/learn.spec.ts` covers one flow per area with axe, plus the test banks: 50
activities per area, the level jump links, and answer keys / model answers that stay
closed until opened. `src/content/seed-sql.test.ts` checks the banks themselves (counts per
level, original-source labels, answer positions spread over the options, distinct options,
each writing model answer inside its own word range).

### Camera observations (removed)

The camera feature and `tests/e2e/vision.spec.ts` were removed on 2026-12-01 at the
owner's request. `classroom-premium.spec.ts` checks that a lesson works voice-only and the
headers test checks `camera=()`.

### Text-to-speech stand-in

`POST /openai/v1/audio/speech` records the request (`/__speech-requests`) and returns a
1.2 s SYNTHETIC tone as WAV. `tests/e2e/exam-levels.spec.ts` uses it for the C2
listening phase and runs A1 end to end plus A2/B2/C1 to their first task.

### Accessibility

axe-core (`@axe-core/playwright`, tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) runs on
desktop and Pixel 7 over every screen: landing, privacy, terms, sign-in, sign-up, forgot
password, 404, onboarding, settings, dashboard, classroom (pre-join, live with camera,
assistant), report, Exam Center, exam runner and report, Learning Center areas, mistakes,
progress and the admin console (`a11y.spec.ts` plus the feature specs). Any violation fails
the test with the rule id and the affected selectors. Audits wait for the streamed
`<title>` first. Day 20 found and fixed three issues this way: loading skeletons put
`aria-label` on a role-less `div` (now `role="status"`); the light `--success` text colour
was 4.05:1 (now ≥ 4.5:1 on every light surface); legal-page links were distinguished by
colour only (now underlined).

### WebRTC loopback

`tests/e2e/realtime-webrtc.spec.ts` bundles the real `RealtimeConnection` with esbuild
and runs it in Chromium against a **local loopback peer** that plays the provider: it
answers the SDP offer, receives the `oai-events` channel, sends SDK-typed synthetic
events and an audio track. This verifies the browser transport (SDP exchange request,
data channel, event parsing, remote audio, teardown) end to end. It does not contact
OpenAI; live calls need a real key (see the roadmap's external blockers).

### Security (Day 20)

- **CSP guard.** Every spec imports `test`/`expect` from `tests/e2e/helpers/fixtures.ts`,
  whose auto fixture fails the test on any `securitypolicyviolation` (page, across
  navigations) or browser "Content Security Policy" console error (workers included). A test
  that provokes a violation on purpose adds the `EXPECTED_CSP_VIOLATION` annotation.
- `tests/e2e/security.spec.ts`: headers on pages, API errors, static files and 404s; a
  `fetch` to a foreign host is refused (`connect-src`); another origin cannot frame the app.
- `tests/e2e/data-isolation.spec.ts` (scenario #12): a second learner gets the 404 page for
  someone else's classroom, report and exam pages, and `404 NOT_FOUND` from every session
  endpoint; requests without our Origin get `403`, signed-out ones `401`. The stand-in keeps
  users' rows apart the way RLS does; the policies themselves are pgTAP-tested.

### Local demo

- `npm run demo` (`scripts/demo.mjs`) starts the same stand-in and `next dev` with
  `NEXT_PUBLIC_DEMO_MODE=1`. It seeds a sample account: SYNTHETIC sessions, mistakes and
  admin access.
- The stand-in's `get_dashboard_stats` mirrors the SQL function over the caller's stored
  rows, using UTC days.

### Production mode, browsers, performance

- `npm run test:e2e:prod` builds and serves the app (`E2E_PRODUCTION=1`): no `'unsafe-eval'`,
  minified bundles, the real worker/Wasm pipeline. The whole suite must pass there too.
- `npm run test:e2e:gemini` (`E2E_AI_PROVIDER=gemini`) runs the server with Gemini as the AI
  provider: token mints, structured outputs and TTS go to the local stand-in
  (`tests/e2e/mock-supabase.mjs`, `/gemini/v1beta/*`), and the browser's Live WebSocket is
  answered by `page.routeWebSocket` following the documented protocol. Covers a full lesson
  (locked token, transcript, unknown-confidence turns, report), a DELF B1 simulation rated
  through Gemini, the C2 audio via Gemini TTS, the free-tier notice (axe) and the privacy
  page. `gemini-live.spec.ts` also runs in the default suite: the real transport in Chromium
  (AudioWorklet capture at 16 kHz, 24 kHz playback) under the app's CSP. Combine with
  `E2E_PRODUCTION=1` for the production CSP.
- `npm run test:e2e:all-browsers` (`E2E_ALL_BROWSERS=1`) adds Firefox, WebKit and iPhone
  projects running the portable specs (no Chromium-only fake media, WebGL or WebRTC
  loopback). Only Chromium is installed in the build sandbox, so these run in CI
  (`.github/workflows/ci.yml`).
- `tests/e2e/performance.spec.ts` (production mode, phone profile): CDP throttling
  (150 ms RTT, 1.6 Mbps, 4× CPU), cold cache; budgets LCP ≤ 2.5 s and ≤ 320 KB compressed JS
  per screen for landing, sign-in, dashboard, learn, exams and classroom. Lab numbers, not
  field data.

### Troubleshooting

- A design-token change in `src/app/globals.css` not showing up after restarting `next dev`
  (seen on Day 20: axe still measured the old colour): Turbopack's persistent dev cache
  served the stale stylesheet. Delete `.next/dev` and restart.
- Running the app against the hosted Supabase project from the cloud sandbox: start the
  server with `NODE_USE_ENV_PROXY=1` (Node's built-in `fetch` ignores `HTTPS_PROXY`
  otherwise, and every auth call fails with the generic error). This applies only to this
  sandbox, not to deployments.

## Required scenario matrix

| #   | Scenario                            | Layer                                                                                                                                                                | Planned day |
| --- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| 1   | New user registration               | E2E ✅ (mock auth) + action unit tests ✅                                                                                                                            | 4           |
| 2   | Existing user login                 | E2E ✅ (mock auth) + action unit tests ✅                                                                                                                            | 4           |
| 3   | Onboarding completion               | E2E ✅ + pgTAP `complete_onboarding` ✅ + domain unit tests ✅                                                                                                       | 5           |
| 4   | AI session creation                 | route integration ✅ + service unit tests ✅ + E2E ✅ (dashboard → classroom in every lesson spec)                                                                   | 6           |
| 5   | Microphone permission denied        | component ✅ + E2E ✅ (stubbed `NotAllowedError`) + mapping unit tests ✅                                                                                            | 7           |
| 6   | Camera permission denied            | **N/A since 2026-12-01** — the camera was removed at the owner's request; the app requests audio only (`camera=()`, voice-only E2E)                                  | 10          |
| 7   | Realtime connection failure         | adapter ✅ + controller ✅ + E2E ✅ (503 not configured, SDP 401 in real WebRTC)                                                                                     | 7           |
| 8   | AI response interruption (barge-in) | transcript reducer + pause monitor ✅ (fixtures) + E2E ✅ (controls reach the provider; manual interrupt) — live barge-in still needs a key                          | 7 / 9       |
| 9   | Session completion                  | E2E ✅ (start → talk → end → completed, summary kept after refresh) + action unit tests ✅                                                                           | 8           |
| 10  | Evaluation generation               | engine unit ✅ (evidence validation, misheard/invented corrections dropped, prompt snapshot) + service ✅ + route ✅ + E2E ✅ (validated report rendered and stored) | 9           |
| 11  | Saving session history              | pgTAP ✅ (`06_classroom.sql`: one conversation, idempotent upsert, storage-off refused) + route/service ✅ + E2E ✅ (stored rows; nothing sent when off)             | 8           |
| 12  | Accessing another user's data       | DB policy tests ✅ (Day 3) + route/service tests ✅ + E2E ✅ (`data-isolation.spec.ts`: pages 404, APIs 404/403/401)                                                 | 3 / 6       |

## Definition of green (per segment)

`npm run check` and `npm run build` pass with zero warnings; new code has tests at the
right layer; docs updated; the roadmap status reflects reality.
