# Technical Architecture

## 1. Stack (pinned on Day 1, 2026-11-28)

| Concern        | Choice                                                                                | Version      | Notes                                                                                                                                                                                                         |
| -------------- | ------------------------------------------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework      | Next.js App Router, Turbopack                                                         | 16.4.6       | **Cache Components + Partial Prefetching enabled** (`next.config.ts`). Read `node_modules/next/dist/docs/` before using a Next API — it differs from older versions (e.g. `middleware.ts` is now `proxy.ts`). |
| UI runtime     | React                                                                                 | 19.3         | Server Components by default; `"use client"` only for interactivity.                                                                                                                                          |
| Language       | TypeScript (strict, `noUncheckedIndexedAccess`)                                       | 5.x          |                                                                                                                                                                                                               |
| Styling        | Tailwind CSS v4 (CSS-first `@theme`)                                                  | 4.3          | Tokens in `src/app/globals.css`.                                                                                                                                                                              |
| Components     | shadcn/ui format on Radix primitives (`radix-ui`)                                     | 1.8          | Registry blocked in the build env → hand-written, `components.json` kept for the CLI.                                                                                                                         |
| Icons / motion | lucide-react / Motion (`motion/react`, formerly Framer Motion)                        | 1.83 / 14.14 |                                                                                                                                                                                                               |
| Validation     | Zod                                                                                   | 4.6          | All API input, env vars, provider events, AI structured output.                                                                                                                                               |
| Auth + DB      | Supabase (Postgres, Auth, Storage, RLS) via `@supabase/ssr`                           | 2.119 / 0.12 |                                                                                                                                                                                                               |
| Realtime AI    | OpenAI Realtime API over WebRTC, server-minted client secrets                         | —            | See [AI_SYSTEM.md](./AI_SYSTEM.md).                                                                                                                                                                           |
| Avatar         | Provider interface; built-in illustrated fallback; Simli (preferred) / Tavus adapters | —            | Day 11.                                                                                                                                                                                                       |
| Vision         | Removed 2026-12-01 (no camera). MediaPipe = dev tool for the portrait rig             | 1.2.3        | #121.                                                                                                                                                                                                         |
| Tests          | Vitest + Testing Library + jsdom; Playwright (E2E)                                    | 5.1 / 1.6x   |                                                                                                                                                                                                               |
| Hosting        | Vercel (Node.js runtime) + Supabase                                                   |              | Cache Components requires the Node.js runtime — never set `runtime = 'edge'`.                                                                                                                                 |

## 2. System overview

```
┌──────────────────────────── Browser ─────────────────────────────┐
│  Next.js client components                                       │
│  ┌───────────────┐  ┌──────────────────┐  ┌───────────────────┐  │
│  │ Classroom UI  │◄─┤ Realtime client  │  │ Vision worker     │  │
│  │ (stage, panel,│  │ (RTCPeerConn +   │  │ (MediaPipe, local │  │
│  │  controls)    │  │  "oai-events" DC)│  │  only, opt-in)    │  │
│  └──────┬────────┘  └───────┬──────────┘  └─────────┬─────────┘  │
│         │ avatar API        │ audio + events        │ aggregates │
│  ┌──────▼────────┐          │                       │            │
│  │ AvatarProvider│          │                       │            │
│  └───────────────┘          │                       │            │
└──────────┬──────────────────┼───────────────────────┼────────────┘
           │ HTTPS (cookies)  │ WebRTC (ephemeral key)│
┌──────────▼──────────────┐   │              ┌────────▼──────────┐
│ Next.js server (Vercel) │   └─────────────►│ OpenAI Realtime   │
│  proxy.ts (session      │                  │ /v1/realtime/calls│
│   refresh, redirects)   │ mint secret ────►│ /client_secrets   │
│  Route handlers / server│                  └───────────────────┘
│   actions (Zod, DAL,    │ evaluation ─────► OpenAI Responses API
│   rate limit)           │
│  AI engine (pure TS)    │ ◄──────────────► Supabase Postgres (RLS)
└─────────────────────────┘                  Supabase Auth
```

**Key properties**

- The permanent OpenAI key lives only on the server. The browser receives a
  short-lived client secret (`ek_…`, default 10 min) and talks to OpenAI directly over
  WebRTC — lowest possible voice latency, no audio relayed through our servers.
- The server composes the teacher instructions from database context (level, goals,
  recurring mistakes, mode) **before** minting the secret, so prompts are not
  client-controlled.
- Transcripts, analytics and evaluations are written through authenticated
  endpoints; RLS guarantees per-user isolation even if an endpoint has a bug.

## 3. Source layout

```
src/
  app/                      Routes only (thin): pages, layouts, route handlers
    (marketing)/            Landing, privacy, terms (+ header/footer)  [Day 2]
    setup/                  Internal integration status (dev only)
    (auth)/                 sign-in, sign-up, reset password          [Day 4]
    (app)/                  Authenticated area: dashboard, exams, learn,
                            progress, settings                         [Day 4+]
    classroom/[sessionId]/  Focused classroom shell (no sidebar)       [Day 8]
    exam/[sessionId]/       Focused exam runner (no sidebar)           [Day 13]
    api/                    Route handlers (realtime secret, sessions…)
    design-system/          Internal showcase (dev only)
  components/
    ui/                     Design-system primitives (shadcn format)
    feedback/               Empty / error / loading states
    brand/                  Logo
    layout/                 Shells, headers, navigation
  features/<feature>/       Feature UI modules (classroom, exam, onboarding…)
  ai/                       Pure TS, no I/O: conversation/ (engine), analysis/ (pauses,
                            speech metrics), evaluation/ (learning feedback)
  exams/                    Versioned exam definitions + schema       [Day 12]
  server/                   server-only services & Data Access Layer
  lib/
    env/                    Typed env (public / server / integration status)
    supabase/               Clients (browser, server, proxy, admin)   [Day 4]
    realtime/               WebRTC transport + event schemas          [Day 7]
    avatar/                 Avatar provider interface + adapters      [Day 11]
    vision/                 MediaPipe worker + metrics                [Day 18]
    utils/                  Small pure helpers
  domain/                   Shared vocabulary (CEFR levels, modes…)
  config/                   Site configuration
supabase/
  migrations/               SQL migrations (source of truth for schema)
  seed.sql                  Seed data
  tests/                    SQL policy tests
tests/
  unit/ e2e/ setup.ts       Cross-cutting tests, fixtures, stubs
docs/                       Product & engineering documentation
```

**Dependency rule:** `app → features → (server | lib | ai | domain)`.
`ai/` and `domain/` never import from `app/`, `features/` or I/O modules, so the
conversation engine is unit-testable and provider-independent.

## 4. Rendering & caching (Next.js 16 Cache Components)

- Data access is **dynamic by default**. Reading cookies/headers (the session) must
  happen inside a `<Suspense>` boundary, otherwise the build fails.
- Marketing pages are static and prerender into the static shell.
- Authenticated pages: static chrome + streamed user content. Session reads go through
  the DAL (`getCurrentUser()`), cached per request with `use cache: private` where useful.
- **Never** cache user data in a shared `use cache` scope unless the function is
  unexported and keyed by the verified user id (see Next docs
  `authentication-with-cache-components.md`). Never put secrets or emails in cache keys.
- Route state is preserved by React `<Activity>` on navigation; realtime/media effects
  must clean up on hide (effects re-run on show) — the classroom must disconnect on
  unmount/hide and never keep the microphone open in a hidden route.

## 5. Authentication & authorization

- Supabase Auth with `@supabase/ssr` cookie sessions.
- `src/proxy.ts` refreshes the session cookie and performs **optimistic** redirects
  (signed-out → `/sign-in`, not onboarded → `/onboarding`).
- Authoritative checks happen in the DAL on every server action / route handler using
  verified claims (`supabase.auth.getClaims()` / `getUser()`), never trusting client
  input for identity.
- RLS on every table (`auth.uid() = user_id`); catalogue tables are read-only to users.
- The Supabase secret key is used only in `src/lib/supabase/admin.ts` (server-only) for
  account deletion.

## 6. API design

- Mutations from forms → **Server Actions**; programmatic/streaming calls (realtime
  secret, transcript batches, evaluation) → **Route Handlers** under `src/app/api`.
- Every input is parsed with Zod; failures return `400` with field errors.
- Uniform error envelope: `{ "error": { "code": "RATE_LIMITED", "message": "…" } }`.
  Messages are user-safe; internal details go to server logs only.
- Expensive endpoints (client secret, evaluation, analysis) are rate-limited per user
  with a Postgres fixed-window counter (`consume_rate_limit()` RPC) — no extra vendor.

| Endpoint (planned)                 | Day   | Purpose                                                          |
| ---------------------------------- | ----- | ---------------------------------------------------------------- |
| `POST /api/sessions`               | 6     | Create a learning session (lesson / practice / exam / placement) |
| `POST /api/sessions/:id/complete`  | 6     | Close a session, store analytics, trigger evaluation             |
| `POST /api/realtime/client-secret` | 7     | Mint an OpenAI client secret for a session                       |
| `POST /api/sessions/:id/messages`  | 8     | Idempotent batched transcript persistence                        |
| `POST /api/sessions/:id/evaluate`  | 9     | Write the learning report once (validated, idempotent)           |
| `POST /api/avatar/session`         | 11    | Mint a Simli session token (key stays on the server)             |
| `POST /api/exams/attempts` …       | 13–14 | Exam lifecycle and evaluation                                    |

## 7. Realtime classroom data flow

1. Client calls `POST /api/sessions` → `learning_session_id`.
2. Client calls `POST /api/realtime/client-secret { sessionId }`. Server verifies
   ownership, rate-limits, loads learner context, builds instructions with `src/ai`,
   calls `POST https://api.openai.com/v1/realtime/client_secrets` (SDK
   `realtime.clientSecrets.create`, 120 s TTL), returns
   `{ clientSecret, expiresAt, model, engineVersion, plan }` (never logged; the composed
   instructions stay on the server).
3. Browser: `getUserMedia({ audio })` → `RTCPeerConnection` → data channel
   `oai-events` → SDP offer → `POST https://api.openai.com/v1/realtime/calls`
   (`Content-Type: application/sdp`, `Authorization: Bearer <ek_…>`) → SDP answer.
4. Remote audio track → `<audio>` element **and** the avatar provider (lip-sync).
5. Server events are Zod-parsed into a typed reducer: transcript items, speaking
   states, VAD timestamps, errors.
6. Finalised transcript items are batched to `POST /api/sessions/:id/messages`
   (only when transcript storage is enabled; `TranscriptSync`, debounced 1.5 s, upsert
   keyed by provider item id; an interrupted teacher turn keeps its generated text,
   which may include words that were never played, and is labelled "interrupted" in the UI).
7. End → `POST /api/sessions/:id/complete` → analytics stored → evaluation → report.

Failure handling: mic denied / no device / device busy, secret mint failure (missing
key → explicit "not configured" state, never a fake teacher), ICE/peer failure →
bounded reconnect with a new secret (2 attempts, history replayed as text items),
data-channel `error` events counted and surfaced in the UI. The orchestration lives in
`RealtimeSessionController` (`src/lib/realtime/session-controller.ts`); see
[AI_SYSTEM.md §1](./AI_SYSTEM.md) for the module table.

## 8. Avatar abstraction

```ts
interface AvatarProvider {
  readonly id: "fallback" | "simli" | "tavus";
  readonly realism: "illustrated" | "realistic"; // UI labels fallbacks explicitly
  connect(options: { container: HTMLElement; teacherAudio: MediaStreamTrack }): Promise<void>;
  setState(state: "idle" | "listening" | "thinking" | "speaking"): void;
  interrupt(): void; // clear buffered lip-sync audio on barge-in
  disconnect(): Promise<void>;
}
```

The conversation engine knows nothing about avatars; the classroom wires the remote
audio track to whichever provider is configured. Simli accepts a `MediaStreamTrack`
directly (`listenToMediastreamTrack`), which keeps OpenAI as the single voice source.

## 9. Security & privacy

- Secrets only in server env; `server-only` import guard on every secret-reading module.
- RLS everywhere; no service-role usage in request paths except account deletion.
- No raw audio persisted by default; transcripts optional; the app never uses the camera
  (removed 2026-12-01, #121).
- Security headers + CSP (Day 20, `src/lib/security/headers.ts`, applied to every response
  by `next.config.ts`): `default-src 'self'`; scripts from our origin only (+ inline and
  formerly `'wasm-unsafe-eval'` for the camera worker — dropped with #121); `connect-src` = self + `https://api.openai.com` (SDP) +
  Simli when configured + validated `CSP_CONNECT_SRC_EXTRA` — the browser never talks to
  Supabase; `worker-src`/`media-src` self + blob; `frame-ancestors`/`frame-src`/`object-src`
  `'none'`; `form-action`/`base-uri` self; nosniff, `X-Frame-Options: DENY`,
  `Referrer-Policy: strict-origin-when-cross-origin`, COOP same-origin, a Permissions-Policy
  allowing the microphone for our origin only (`camera=()`), HSTS on HTTPS. Every E2E test fails on a
  CSP violation (`tests/e2e/helpers/fixtures.ts`).
- Guardrail tests read the source: every Route Handler uses `handleRoute` +
  `assertSameOrigin` → `requireApi*` → `parseJsonBody` in that order, every provider endpoint
  reaches its rate limit, every non-auth Server Action establishes identity
  (`src/server/route-conventions.test.ts`).
- Retention: `purge_expired_user_data()` runs daily from pg_cron once
  `schedule_retention_purge()` has been run (docs/DEPLOYMENT.md §2).
- Data deletion: all user rows cascade from `auth.users`; account deletion endpoint.

## 10. Environments & configuration

See `.env.example`. `src/lib/env/integrations.ts` reports which providers are
configured; the UI uses it to show honest "not configured" states.

## 11. Architectural decisions log

| #   | Decision                                                                                                          | Rationale                                                                                                                                                                |
| --- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Keep Next.js 16 **Cache Components** on                                                                           | Default in 16.4 and the documented future default; static shells make marketing and app chrome instant. Cost: session reads need Suspense boundaries.                    |
| 2   | Browser ↔ OpenAI WebRTC with ephemeral secrets                                                                    | Lowest latency; documented flow; server never relays audio.                                                                                                              |
| 3   | Postgres-based rate limiting                                                                                      | Avoids another vendor; atomic `INSERT … ON CONFLICT` counter.                                                                                                            |
| 4   | Hand-written shadcn-format components                                                                             | Registry blocked in build env; output is identical in structure.                                                                                                         |
| 5   | Simli as first realistic avatar                                                                                   | Accepts the OpenAI audio track directly → single voice source, real lip-sync; Tavus echo mode kept as alternative.                                                       |
| 6   | Exam definitions as versioned JSON + Zod                                                                          | New scenarios without code changes; each evaluation stores the definition version.                                                                                       |
| 7   | Separate learning feedback vs exam scoring                                                                        | Different rubrics, different policies (exam: no hints/corrections).                                                                                                      |
| 8   | Scroll reveals via CSS scroll-driven animations                                                                   | Zero JS, no hydration mismatch, content visible without support/JS; Motion is reserved for stateful UI (classroom).                                                      |
| 9   | Browser preferences via `useSyncExternalStore` with a server snapshot                                             | Hydration-safe reads of `matchMedia` (reduced motion); reading them during render caused a hydration mismatch.                                                           |
| 10  | Internal pages (`/setup`, `/design-system`) gated by `ENABLE_INTERNAL_TOOLS` at build time                        | They are static; the flag is evaluated during prerender.                                                                                                                 |
| 11  | AI-generated results are written by the server with the Supabase secret key; learners can only read/delete them   | Prevents forged reports/scores; RLS stays simple. `SUPABASE_SECRET_KEY` is therefore required for evaluation.                                                            |
| 12  | Composite `(id, user_id)` foreign keys between owned tables                                                       | Database-level guarantee that children belong to the same learner as their parent, independent of RLS.                                                                   |
| 13  | Transcript-storage and camera-consent preferences enforced in RLS                                                 | Privacy promises hold even if application code has a bug.                                                                                                                |
| 14  | Local PostgreSQL + Supabase shim for migrations/tests when Docker is unavailable                                  | Keeps `supabase test db`-compatible pgTAP tests runnable everywhere.                                                                                                     |
| 15  | User FKs reference `public.profiles`, not `auth.users`                                                            | Enables PostgREST relationship embedding; the cascade chain still starts at `auth.users`.                                                                                |
| 16  | `await connection()` at the start of the DAL session read                                                         | Token validation is time-dependent; with Partial Prefetching Next prerenders with cookies available, and `Date.now()` there is an error.                                 |
| 17  | Both `/auth/callback` (PKCE code) and `/auth/confirm` (token hash)                                                | PKCE works with default email templates; token-hash templates also work when the link is opened on another device.                                                       |
| 18  | Auth E2E against an in-memory GoTrue/PostgREST stand-in                                                           | Exercises real cookies/proxy/actions in CI and in this sandbox without Supabase.                                                                                         |
| 19  | Redirect URLs built from `NEXT_PUBLIC_SITE_URL`, never the Host header                                            | Prevents host-header injection into emailed links.                                                                                                                       |
| 20  | Onboarding saved by one SECURITY INVOKER function (`complete_onboarding`)                                         | Profile, preferences and goal change atomically under the learner's own RLS.                                                                                             |
| 21  | `requireOnboardedLearner()` gate in the DAL                                                                       | Learning pages never render for a learner without a level; onboarding redirects away once complete.                                                                      |
| 22  | Deterministic, rule-based lesson recommender (`src/domain/recommendations.ts`)                                    | Explainable ("this came up 4 times"), testable, no AI cost; can be replaced later.                                                                                       |
| 23  | Native `<select>` for settings, Radix radio cards for onboarding                                                  | Best accessibility/mobile behaviour for dense forms; rich cards where choices need explanation.                                                                          |
| 24  | Admin console as its own segment (5b) with `app_metadata.role`                                                    | Requested by the owner; app_metadata cannot be edited by users, unlike user_metadata.                                                                                    |
| 25  | Admin reads via SECURITY DEFINER functions with an `is_admin()` check, not by widening RLS                        | Learner tables keep simple owner-only policies; admin access is explicit, auditable and testable.                                                                        |
| 26  | Admin detail views expose metadata only; every view is logged                                                     | Data minimisation (GDPR) and accountability; transcripts stay private to the learner.                                                                                    |
| 27  | Proxy returns 404 for `/admin` without the admin claim                                                            | Does not reveal the console; the database check is still authoritative.                                                                                                  |
| 28  | Mutating Server Actions call `refresh()`                                                                          | With `<Activity>`, previously visited routes stay mounted; refreshing prevents stale views.                                                                              |
| 29  | Pathname-dependent client navs render inside `<Suspense>` with a static fallback                                  | Required by Cache Components on dynamic routes.                                                                                                                          |
| 30  | Engine output is a provider-independent `SessionPlan`; OpenAI field mapping lives in the realtime adapter         | Provider can change without touching prompt logic; the plan is fully unit-testable.                                                                                      |
| 31  | Reviewed instruction snapshot                                                                                     | Prompt changes are visible diffs in code review, like code.                                                                                                              |
| 32  | Route Handlers enforce same-origin `Origin` on POST in addition to SameSite cookies                               | Defence in depth against CSRF for cookie-authenticated JSON APIs.                                                                                                        |
| 33  | Session status changes use a guarded update (`status = current`)                                                  | Concurrent requests cannot apply two transitions; idempotent when repeated.                                                                                              |
| 34  | Durations computed on the server from `started_at`, capped at 3 h                                                 | Clients cannot inflate practice time; abandoned tabs don't skew statistics.                                                                                              |
| 35  | Client secret TTL 120 s, minted per connection attempt                                                            | A secret can open several sessions until it expires; a short TTL limits the damage if one leaks.                                                                         |
| 36  | Browser SDP exchange with `fetch`, mirroring the SDK's `calls.create({ sdp })`                                    | Same request as the official SDK without shipping the SDK to the browser.                                                                                                |
| 37  | Steering via `system` message items, never `response.instructions`                                                | `response.instructions` replaces the session instructions and would drop the level/mode rules.                                                                           |
| 38  | Framework-agnostic `RealtimeSessionController` exposing `subscribe`/`getSnapshot`                                 | Testable without React; plugs into `useSyncExternalStore`; one place guarantees the microphone is released.                                                              |
| 39  | Reconnect replays the last 8 final turns as text items                                                            | A new provider session is empty; text history restores context without re-sending audio.                                                                                 |
| 40  | ASR confidence = lowest token probability per word; no logprobs ⇒ "unknown"                                       | Conservative: one uncertain token makes the word uncertain; absence of data is never read as high confidence.                                                            |
| 41  | Classroom outside the `(app)` sidebar layout                                                                      | A focused, full-width stage on phones; Day 10 builds the premium classroom on it.                                                                                        |
| 42  | Lessons start with a Server Action that refuses to create a session when `OPENAI_API_KEY` is missing              | No dead sessions; the dashboard disables the button and says why.                                                                                                        |
| 43  | Transcript sync only after the session is confirmed `active`; debounced, serial, idempotent, bounded retries      | The messages API accepts active/completed sessions only; failures never interrupt the lesson.                                                                            |
| 44  | Transcripts off ⇒ the client sends nothing (and the server and RLS would refuse)                                  | Privacy holds at three layers; transcript text only leaves the browser towards the AI provider.                                                                          |
| 45  | Ended sessions render inside the same `<Classroom>` client component                                              | `refresh()` after finishing re-renders the page without unmounting the lesson summary.                                                                                   |
| 46  | `ensure_conversation()` + unique `(session_id, stage_key) nulls not distinct`                                     | Exactly one conversation per session/stage, even with concurrent batches.                                                                                                |
| 47  | E2E OpenAI stand-in via `OPENAI_BASE_URL`; the SDP POST is intercepted and answered by an in-page loopback peer   | The whole classroom runs in a real browser and WebRTC stack with no provider calls; synthetic events are SDK-typed.                                                      |
| 48  | Pause monitor is a pure reducer fed by realtime events and the browser clock                                      | No audio leaves the browser for pause detection; fully unit-testable.                                                                                                    |
| 49  | The reply to our own nudge continues the same silence                                                             | "Help" still arrives at the configured time from the original question.                                                                                                  |
| 50  | Learning feedback via Responses API structured output with `store: false` and a constraint-free model schema      | Strict structured outputs, minimal provider retention; limits are enforced by our validator.                                                                             |
| 51  | Validate AI feedback against the transcript before storage                                                        | Quotes must be real, ratings need evidence, misheard text is never a mistake.                                                                                            |
| 52  | Fewer than 15 learner words → empty report without a model call                                                   | Honest, and no cost for empty sessions.                                                                                                                                  |
| 53  | Report `metrics` jsonb is versioned and read through `reportMetricsSchema`                                        | Unknown versions render an error state instead of crashing.                                                                                                              |
| 54  | Transcripts off → the browser sends turns once for the report; no quotes stored                                   | Learners keep feedback without stored transcripts; documented in the privacy policy.                                                                                     |
| 55  | Report lives under `/reports/[sessionId]` (protected prefix)                                                      | The proxy already guards `/reports`; pages still verify the learner.                                                                                                     |
| 56  | Avatar: keyless 3D teacher by default, Simli when configured (owner decision, Day 11)                             | A teacher face for everyone without a paid key; realistic video stays optional and labelled.                                                                             |
| 57  | Camera = separate local stream, never added to the peer connection                                                | Video never leaves the browser; switching it off cannot affect the voice.                                                                                                |
| 58  | Live assistant shows only what can be measured honestly (metrics, expressions, unclear words)                     | Live corrections need post-turn analysis (Day 16); no fake hints.                                                                                                        |
| 59  | Transcript tab content is force-mounted and hidden when inactive                                                  | The log keeps updating and scrolling; no lost turns when switching tabs.                                                                                                 |
| 60  | Single-key shortcuts with a help dialog, ignored while typing or with modifiers                                   | Fast for keyboard users without hijacking browser shortcuts.                                                                                                             |
| 61  | axe-core (WCAG 2.1 A/AA) in the E2E suite                                                                         | Accessibility regressions fail the build like any other bug.                                                                                                             |
| 62  | `*-soft-foreground` text tokens for soft status backgrounds                                                       | Badges meet 4.5:1 contrast in light and dark themes.                                                                                                                     |
| 63  | Built-in avatar drawn with Three.js from primitives, lazy-loaded                                                  | No paid service, no external assets to license; the character is original.                                                                                               |
| 64  | Lip-sync from voice loudness (RMS), not visemes                                                                   | Works with any voice stream and needs no extra provider events; honest for a stylised face.                                                                              |
| 65  | Avatar fallback chain Simli → 3D → illustration, labelled at each step                                            | Learners always have a teacher face; nothing is passed off as more real than it is.                                                                                      |
| 66  | Simli REST calls made by our server, SDK used only in the browser                                                 | The API key never leaves the server; mirrors the SDK's own helpers exactly.                                                                                              |
| 67  | When an avatar plays the voice itself, the controller mutes its own playback                                      | Lip-sync stays aligned and the learner never hears the voice twice.                                                                                                      |
| 68  | Exam definitions and scenarios as JSON, parsed by Zod at module load                                              | Content changes without code; an invalid file fails tests and the build.                                                                                                 |
| 69  | Per-criterion `verification` + schema rule "verified exam ⇒ all criteria verified"                                | Unverified grid data can never be shown as official by mistake.                                                                                                          |
| 70  | C2 rubric `scoring: "levels_only"`                                                                                | Its criterion points are unknown; performance levels only, no invented totals.                                                                                           |
| 71  | Exam content in `src/exams` (pure), history via `src/server/exams.ts` under RLS                                   | Same layering as the conversation engine; attempts store `definition_version` and `scenario_key`.                                                                        |
| 72  | Accessible names via `aria-label` instead of `sr-only` spans with leading spaces                                  | The accessible-name algorithm drops the space at the span boundary.                                                                                                      |
| 73  | One realtime session per exam; tasks change through system notes driven by client timers                          | No reconnects between tasks; the examiner never moves on by itself.                                                                                                      |
| 74  | Preparation runs offline (no realtime connection)                                                                 | No provider cost or microphone while the candidate prepares.                                                                                                             |
| 75  | `src/exams/catalog` (client-safe) vs `src/exams/scenarios` (server/pure) + `candidateMaterial()`                  | The browser never receives the examiner's questions, hidden role or stance.                                                                                              |
| 76  | A reloaded timed exam is closed, not resumed                                                                      | Resuming would hide lost time and misrepresent the simulation.                                                                                                           |
| 77  | Ended-early attempts are stored as `abandoned` and never scored                                                   | Partial performances aren't compared with full grids.                                                                                                                    |
| 78  | Dev route indicator disabled under Playwright (`PLAYWRIGHT=1`)                                                    | It overlays controls on phone-sized E2E runs; production is unaffected.                                                                                                  |
| 79  | Exam model picks level indices; points come from the rubric                                                       | The model can't invent points or criteria; scores follow the stored grid.                                                                                                |
| 80  | No total while any criterion is unrated (pronunciation from text)                                                 | A partial estimate is shown and labelled instead of a misleading /25.                                                                                                    |
| 81  | Task segmentation by transcript position (`fromSequence`)                                                         | Turn positions are exact, unlike wall-clock times across reconnects.                                                                                                     |
| 82  | Exam ratings share `/api/sessions/:id/evaluate`, dispatched by kind                                               | One client flow and rate limit for both report types.                                                                                                                    |
| 83  | C2 audio = server-side TTS of an original script, audio only to the browser                                       | No real recordings to copy; the script stays examiner material; labelled AI voice.                                                                                       |
| 84  | Audio only before the examiner connects; fetched once per session                                                 | Matches the test (two listenings, then preparation) and bounds TTS cost.                                                                                                 |
| 85  | Listening has no pause/seek controls                                                                              | Faithful to the test conditions; notes are allowed while listening.                                                                                                      |
| 86  | Unknown ASR confidence (no logprobs) is `null`, never `[]`                                                        | A turn we can't vouch for is never reported as a mistake (it can still be quoted).                                                                                       |
| 87  | Live notes are shown, not stored; the validated report stays the record                                           | No double counting; one place where mistakes are validated.                                                                                                              |
| 88  | Live analysis serial, one request per turn, `reasoning: minimal`                                                  | Bounded cost and latency; stops on 503/429 instead of retrying.                                                                                                          |
| 89  | Focused practice via `focus_rule_key` (controlled vocabulary only)                                                | Rule keys, never free text, reach the instructions; DB check mirrors it.                                                                                                 |
| 90  | Pronunciation = realtime model's impression, out of band, not stored                                              | Audio stays browser↔OpenAI; no invented scores; labelled as an impression.                                                                                               |
| 91  | Out-of-band responses routed by `metadata.purpose`                                                                | They never touch the transcript, active-response tracking or pause nudges.                                                                                               |
| 92  | Charts are HTML + SVG (`TrendChart`), no chart library                                                            | Crisp text at any width, token colours, keyboard + table access, small bundle.                                                                                           |
| 93  | MediaPipe assets vendored to our origin (not a CDN), model SHA-256 pinned                                         | No third-party fetch at runtime; deterministic, verifiable assets.                                                                                                       |
| 94  | Vision worker network restricted to its own origin                                                                | MediaPipe's built-in usage logging would otherwise leave the device.                                                                                                     |
| 95  | Landmark geometry only (no blendshapes/matrices)                                                                  | Neutral framing/posture facts; nothing expression-based to misuse.                                                                                                       |
| 96  | Self-study exercises checked on the device, not stored                                                            | Practice answers aren't AI results; no extra tables or privacy surface.                                                                                                  |
| 97  | Writing feedback validated and never stored                                                                       | Same honesty rules as reports; learners' texts don't accumulate on our side.                                                                                             |
| 98  | TTS on request (button), one synthesis per material per visit                                                     | Bounded cost; no audio generated for pages merely viewed.                                                                                                                |
| 99  | Pronunciation self-recording stays in memory (MediaRecorder)                                                      | Learners can compare with the model without any audio leaving the device.                                                                                                |
| 100 | CSP without nonces: inline scripts allowed, everything else strict                                                | Cache Components prerenders static shells with Next's inline bootstrap; the Next 16 guide says nonces are incompatible with partial prerendering.                        |
| 101 | Security headers from `next.config.ts` `headers()` (computed at build), on every path                             | Covers pages, API, static files and 404s alike; deterministic. Cost: rebuild after changing Simli/CSP variables.                                                         |
| 102 | `connect-src` = self + OpenAI SDP (+ Simli when configured, + validated extras); invalid extras fail the build    | The browser never needs Supabase; Simli's LiveKit host is assigned at runtime, so it is opt-in by env instead of a wildcard.                                             |
| 103 | Zod `jitless` on the client (`src/instrumentation-client.ts`)                                                     | Zod's `new Function` probe is reported as a CSP violation without `'unsafe-eval'`; results are identical.                                                                |
| 104 | Every E2E test fails on a CSP violation (auto fixture); suite also runs against `next build && next start`        | The policy is proven against real flows (WebRTC, worker + Wasm, TTS blobs, recording), not just asserted.                                                                |
| 105 | Retention purge scheduled by an idempotent operator function; the migration never creates pg_cron itself          | Enabling pg_cron on hosted Supabase could not be verified here; a failing `db push` would be worse than an explicit launch step.                                         |
| 106 | Source-scanning guardrail tests for routes and Server Actions                                                     | Cheap, fast, and stop a new endpoint from skipping origin/identity/rate-limit checks.                                                                                    |
| 107 | CI on pull requests and manual dispatch only                                                                      | Full E2E in three engines costs Actions minutes; no surprise runs on every push.                                                                                         |
| 108 | pg_cron enabled by migration where the server offers it (supersedes the "never creates" half of #105)             | Supabase's own Cron → Install guide gives the SQL; verified on the hosted project. Servers without pg_cron only get a notice.                                            |
| 109 | `consume_rate_limit` allow-lists the app's buckets and windows ≥ 60 s                                             | Supabase security advisor: a signed-in user could call the RPC directly with invented buckets and create a row per call. A unit test keeps both lists in sync.           |
| 110 | Local demo = the real app on the E2E stand-in (`npm run demo`) with a seeded sample account and a demo banner     | Lets anyone see every screen without keys or a hosted project. The banner keeps sample data from being taken as real. No live AI is faked.                               |
| 111 | Gemini as a second AI provider behind the same event stream (`AI_PROVIDER=auto\|openai\|gemini`)                  | The owner asked for a free/cheaper working examiner; translating Gemini Live messages into the existing events keeps the classroom, exam runner and tests unchanged.     |
| 112 | Gemini Live via a raw WebSocket in the browser, the official SDK only on the server                               | The browser SDK bundle is ~1.2 MB (budget 320 KB); the wire format is taken from the SDK source and docs and type-checked against the SDK's message types.               |
| 113 | Session locked in the ephemeral token (`liveConnectConstraints` + field mask incl. `tools`)                       | Mirrors OpenAI's server-composed session: a leaked token can't change the examiner, model, voice or add tools.                                                           |
| 114 | Gemini transcripts = unknown confidence; no pronunciation impressions; no mistakes from Gemini turns              | No ASR confidence or out-of-band answers exist in Gemini Live; the privacy invariants win over feature parity.                                                           |
| 115 | Resume across Gemini's ~10-minute connection resets with session handles; fall back to a fresh, replayed session  | Exams last longer than one connection; resumption keeps the examiner's context without spending a reconnect attempt.                                                     |
| 116 | `GEMINI_BILLING=free` by default ⇒ a data-use notice before lessons/exams and on the privacy page                 | Google may use free-tier data and humans may review it; learners must know before they speak. Declaring `paid` removes the notice.                                       |
| 117 | Local loudness VAD feeds the pause monitor for Gemini; end-of-turn silence 1.6–2 s                                | Gemini's transcript arrives late, so long answers looked like silence and got nudged mid-sentence; learners pause longer than the 0.8 s default.                         |
| 118 | Gemini turns decided on the device: 10 s of silence or "I've finished" (supersedes the silence part of #117)      | Owner: "wait until I finish; answer after ~10 s of silence". Gemini's VAD can't be made that patient reliably and offers no "finished" signal in automatic mode.         |
| 119 | Report generation retries 429/5xx, then a smaller real Gemini model; the report records which model answered      | Free-tier 503s left learners without any report. A fallback model is a real result, not a simulation, and is labelled in `analysis_model`.                               |
| 120 | With Gemini, multi-word verbatim mistakes are reported, labelled "unverified transcript"                          | No provider confidence exists; the owner needs mistake feedback. Single words (most likely misheard) and invented quotes are still never reported.                       |
| 121 | Camera removed entirely (no self-view, no on-device analysis); `Permissions-Policy: camera=()`                    | Owner request. Removes the MediaPipe runtime, the worker and `'wasm-unsafe-eval'` from production; legacy DB columns are written null/false, no migration.               |
| 122 | Photoreal teacher = owner-made AI portrait of a fictional person, warped by a WebGL shader from the voice         | No licensed realistic avatar is free; the shown Gaussian-splat demo has no licence. Landmarks are found offline; nothing new reaches the browser but an image and a rig. |
| 123 | 50 practice tests per area as typed content; answer positions spread by `spreadAnswers()`; keys closed by default | Owner request. Authors write options in any order; a stable hash rotation avoids “always B” patterns. Native `<details>` works without JS and for screen readers.        |
