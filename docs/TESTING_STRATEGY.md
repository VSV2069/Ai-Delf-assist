# Testing Strategy

## Commands

| Command                 | What it runs                                                                                          |
| ----------------------- | ----------------------------------------------------------------------------------------------------- |
| `npm run typecheck`     | `next typegen` + `tsc --noEmit` (strict)                                                              |
| `npm run lint`          | ESLint flat config (Next core-web-vitals + TypeScript), zero warnings                                 |
| `npm run test`          | Vitest unit & component tests (jsdom)                                                                 |
| `npm run test:coverage` | Same with V8 coverage                                                                                 |
| `npm run check`         | typecheck → lint → test                                                                               |
| `npm run build`         | Production build (must pass before a segment is marked done)                                          |
| `npm run test:e2e`      | Playwright E2E (desktop + mobile Chromium) against `next dev` and an in-memory Supabase Auth stand-in |
| `npm run test:db`       | pgTAP schema/RLS/function/admin tests on a throwaway Postgres (135 assertions)                        |

## Test layers

| Layer                      | Tool                                                 | Scope                                                                                                                         | Location                                                        |
| -------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Unit                       | Vitest                                               | Pure logic: domain, AI engine (instruction composition, level profiles, pause monitor, scoring math), validators, env parsing | `src/**/*.test.ts` next to the code                             |
| Component                  | Vitest + Testing Library                             | UI states (empty / error / loading), forms, permission prompts, classroom controls                                            | `src/**/*.test.tsx`                                             |
| Route / action integration | Vitest                                               | Route handlers & server actions with a mocked Supabase client and mocked `fetch` to OpenAI                                    | `tests/unit/api/**`                                             |
| Provider adapters          | Vitest                                               | Realtime event parsing/reducer against **recorded event fixtures**; avatar adapters against fakes                             | `src/lib/realtime/*.test.ts`, `tests/fixtures/realtime/*.jsonl` |
| Database policies          | SQL tests (pgTAP-style assertions) on local Postgres | RLS isolation, triggers, functions                                                                                            | `supabase/tests/*.sql`                                          |
| End-to-end                 | Playwright (Chromium, WebKit, mobile emulation)      | User journeys with fake media devices                                                                                         | `tests/e2e/**`                                                  |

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

### WebRTC loopback

`tests/e2e/realtime-webrtc.spec.ts` bundles the real `RealtimeConnection` with esbuild
and runs it in Chromium against a **local loopback peer** that plays the provider: it
answers the SDP offer, receives the `oai-events` channel, sends SDK-typed synthetic
events and an audio track. This verifies the browser transport (SDP exchange request,
data channel, event parsing, remote audio, teardown) end to end. It does not contact
OpenAI; live calls need a real key (see the roadmap's external blockers).

## Required scenario matrix

| #   | Scenario                            | Layer                                                                                             | Planned day |
| --- | ----------------------------------- | ------------------------------------------------------------------------------------------------- | ----------- |
| 1   | New user registration               | E2E ✅ (mock auth) + action unit tests ✅                                                         | 4           |
| 2   | Existing user login                 | E2E ✅ (mock auth) + action unit tests ✅                                                         | 4           |
| 3   | Onboarding completion               | E2E ✅ + pgTAP `complete_onboarding` ✅ + domain unit tests ✅                                    | 5           |
| 4   | AI session creation                 | route integration ✅ + service unit tests ✅                                                      | 6           |
| 5   | Microphone permission denied        | component ✅ + E2E ✅ (stubbed `NotAllowedError`) + mapping unit tests ✅                         | 7           |
| 6   | Camera permission denied            | component + E2E                                                                                   | 10          |
| 7   | Realtime connection failure         | adapter ✅ + controller ✅ + E2E ✅ (503 not configured, SDP 401 in real WebRTC)                  | 7           |
| 8   | AI response interruption (barge-in) | transcript reducer ✅ (fixtures, Day 7) + classroom E2E                                           | 7 / 9       |
| 9   | Session completion                  | route integration + E2E                                                                           | 8           |
| 10  | Evaluation generation               | unit (schema, evidence validation) + route integration                                            | 9 / 14      |
| 11  | Saving session history              | route integration + DB                                                                            | 8           |
| 12  | Accessing another user's data       | DB policy tests ✅ (Day 3) + route/service tests ✅ (sessions scoped by `user_id`, 404 otherwise) | 3 / 6       |

## Definition of green (per segment)

`npm run check` and `npm run build` pass with zero warnings; new code has tests at the
right layer; docs updated; the roadmap status reflects reality.
