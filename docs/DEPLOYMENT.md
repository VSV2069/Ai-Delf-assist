# Deployment guide

How to take DELF AI Examiner from this repository to a production URL, and how to check
it before inviting learners. Target platform: **Vercel** (Node.js runtime) + **Supabase**
(Auth + Postgres) + **OpenAI** (Realtime, Responses, TTS). Simli is optional.

> Status (2026-11-29): every step below that touches a hosted service has **not been run
> from the build sandbox**: OpenAI, Supabase and Simli hosts are blocked there. Each
> one is marked _first live run_ in the smoke test (§6). Treat the first deployment as a
> staging rollout.

## 1. Prerequisites

- Node.js 22 (≥ 20.9), npm 10+.
- A Supabase project (any region close to your learners).
- An OpenAI API key with access to the Realtime API, the Responses API and TTS, and a
  usage limit set in the OpenAI dashboard.
- Optional: a Simli API key and face ID (realistic avatar). Without them the classroom uses
  the labelled built-in 3D teacher.

## 2. Supabase

1. **Schema**: `npx supabase link --project-ref <ref>` then `npx supabase db push`
   (applies `supabase/migrations/*` in order).
2. **Catalogue**: run `supabase/seed.sql` once in the SQL editor (speaking topics, grammar,
   listening, reading, writing, pronunciation material, vocabulary). All of it is
   original practice content.
3. **Auth URLs** (Authentication → URL configuration): set the site URL to the production
   URL, and add `<site>/auth/callback` and `<site>/auth/confirm` as redirect URLs.
4. **Email templates** (recommended, so links work on another device):
   - Confirm signup:
     `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/onboarding`
   - Reset password:
     `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password`
5. **Email sending**: Supabase's built-in mailer is rate-limited and meant for testing.
   Configure custom SMTP before launch.
6. **Retention purge (required)**: learners can choose how long transcripts are kept
   (`data_retention_days`). The purge runs from pg_cron:
   1. Enable the `pg_cron` extension (Database → Extensions).
   2. Run `select public.schedule_retention_purge();` once in the SQL editor.
   3. Check it: `select jobname, schedule, command from cron.job;` should list
      `purge-expired-user-data` daily at `17 3 * * *` (UTC).

   If pg_cron was already enabled when the migration ran, the job is scheduled
   automatically; step 2 is idempotent either way. **Until this is done, retention
   periods are not enforced.** The pg_cron branch has not been run against a hosted
   project yet (the local test cluster has no pg_cron).

7. **Admin**: sign up with your own account, then follow README → "Super admin".

## 3. Vercel

1. Import the repository. Framework preset: Next.js. Build command: `npm run build`
   (its `prebuild` step vendors the MediaPipe Wasm from `node_modules` and downloads the
   face model from `storage.googleapis.com`, verifying its SHA-256). Node.js 22.
2. Set the environment variables (§4) for Production and Preview **before the first
   build**. The security headers and CSP are computed at build time.
3. Deploy. Use a Preview deployment with its own Supabase project, or at least separate
   auth redirect URLs, for staging.
4. Domain: add the custom domain, then set `NEXT_PUBLIC_SITE_URL` to it and redeploy.
   HTTPS turns on HSTS and `upgrade-insecure-requests`.

Do not set `export const runtime = 'edge'` anywhere: the server code uses Node APIs.

## 4. Environment variables

| Variable                                                                                                                                                  | Where          | Required          | Notes                                                                                      |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | ----------------- | ------------------------------------------------------------------------------------------ |
| `NEXT_PUBLIC_SITE_URL`                                                                                                                                    | public         | yes               | Exact production origin (`https://…`). Used for email links, metadata, the origin check.   |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`                                                                                        | public         | yes               | Publishable key only (`sb_publishable_…`). Never put a secret in a `NEXT_PUBLIC_` var.     |
| `SUPABASE_SECRET_KEY`                                                                                                                                     | server         | yes               | Writes AI reports, mistakes and exam scores; deletes accounts. Bypasses RLS: server only.  |
| `OPENAI_API_KEY`                                                                                                                                          | server         | yes               | Mints short-lived Realtime client secrets; reports; TTS. Never sent to the browser.        |
| `OPENAI_REALTIME_MODEL`, `OPENAI_REALTIME_VOICE`, `OPENAI_TRANSCRIPTION_MODEL`, `OPENAI_ANALYSIS_MODEL`, `OPENAI_TTS_MODEL`, `OPENAI_LIVE_ANALYSIS_MODEL` | server         | no                | Defaults in `.env.example` / `docs/AI_SYSTEM.md`. Check them against the live models list. |
| `AVATAR_PROVIDER`, `SIMLI_API_KEY`, `SIMLI_FACE_ID`                                                                                                       | server + build | no                | `simli` also opens the CSP for `api.simli.ai` (https + wss).                               |
| `CSP_CONNECT_SRC_EXTRA`                                                                                                                                   | build          | with Simli        | Extra `connect-src` origins, e.g. the LiveKit host Simli assigns (see §5).                 |
| `OPENAI_BASE_URL`, `SIMLI_BASE_URL`                                                                                                                       | —              | **never in prod** | Test stand-ins and proxies only.                                                           |
| `ENABLE_INTERNAL_TOOLS`                                                                                                                                   | build          | no                | Leave unset: it exposes `/setup` and `/design-system`.                                     |

## 5. Security headers and Content-Security-Policy

Set for every response in `next.config.ts` from `src/lib/security/headers.ts`:

- `Content-Security-Policy`:
  - `default-src 'self'`.
  - `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'`.
  - `connect-src 'self' https://api.openai.com` plus Simli and `CSP_CONNECT_SRC_EXTRA`.
  - `worker-src 'self' blob:` and `media-src 'self' blob:`.
  - `frame-ancestors 'none'`, `frame-src 'none'`, `object-src 'none'`, `form-action 'self'`, `base-uri 'self'`.
- `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
  `Referrer-Policy: strict-origin-when-cross-origin`, `Cross-Origin-Opener-Policy: same-origin`.
- `Permissions-Policy`: camera, microphone, autoplay and fullscreen are allowed for our
  own origin only; the rest are off.
- `Strict-Transport-Security: max-age=31536000` when the site URL is HTTPS.

Why inline scripts are allowed: Cache Components prerenders static shells that contain
Next's inline bootstrap scripts, and nonces are incompatible with partial prerendering
(Next 16 CSP guide). Instead, the browser may only load scripts from our origin, and
may only connect to our origin and OpenAI's SDP endpoint. The browser never talks to
Supabase directly.

**Simli + LiveKit:** `simli-client` gets its LiveKit server URL from Simli at runtime, so
that host cannot be known in advance. When enabling Simli on staging, open the classroom,
read the blocked host from the browser console's CSP report, add it to
`CSP_CONNECT_SRC_EXTRA` (e.g. `wss://<project>.livekit.cloud`), and redeploy. Not
verified yet: Simli's hosts are unreachable from the build sandbox.

Check after deploy:

```bash
curl -sI https://<site>/ | grep -iE 'content-security|strict-transport|x-frame|permissions-policy|referrer'
```

## 6. Smoke test after each deployment

With a real account on the deployed site. Items marked _first live run_ have only run
against local stand-ins so far.

1. Sign up → confirmation email → `/auth/confirm` → onboarding → dashboard. _(first live run: email)_
2. Start a lesson and join it: the microphone prompt appears and the teacher speaks; barge-in
   interrupts; Repeat and Slower work. _(first live run: OpenAI Realtime)_
3. End the lesson → report appears with the disclaimer; mistakes are your own words.
   _(first live run: Responses API)_
4. Exams: DELF B1 full run → exam report shows "practice estimate", pronunciation "not
   assessable". DALF C2: the audio document plays twice. _(first live run: examiner, TTS)_
5. Learning Center: listening and pronunciation "Load the recording" (TTS); writing
   feedback. _(first live run)_
6. Camera: with consent, observations appear in the report; DevTools → Network shows no
   requests to other hosts from the vision worker.
7. Settings: turn transcripts off → a lesson stores no messages; delete learning data;
   delete the account.
8. Headers (§5) and `select jobname from cron.job;` (§2.6).
9. Browser console: no CSP violations on the pages above.

## 7. Limits, cost and abuse controls

Per learner, per hour (`src/server/rate-limit.ts`, enforced in Postgres before any
provider call):

| Endpoint                   | Limit |
| -------------------------- | ----: |
| create session             |    30 |
| realtime client secret     |    20 |
| evaluation (lesson + exam) |    20 |
| exam audio (C2 TTS)        |     6 |
| learning audio (TTS)       |    30 |
| writing feedback           |    20 |
| live notes (turn analysis) |   240 |
| avatar session             |    30 |
| transcript sync (batches)  |   900 |

Also set a monthly budget and alerts in the OpenAI dashboard: rate limits cap a single
account, not the number of accounts.

## 8. Rollback and data

- Vercel: promote the previous deployment. Migrations are additive. Never edit an applied
  migration; fix forward with a new one.
- Account deletion cascades from `auth.users`. Raw audio and video are never stored.
  Transcripts are stored only while `store_transcripts` is on and only until the
  retention purge removes them.

## 9. Launch checklist

- [ ] Supabase: migrations pushed, seed loaded, auth URLs and email templates set, custom SMTP.
- [ ] Retention purge scheduled (`cron.job` lists `purge-expired-user-data`).
- [ ] Vercel env vars set for Production and Preview; `OPENAI_BASE_URL` and `ENABLE_INTERNAL_TOOLS` unset.
- [ ] OpenAI usage limit and alerts configured.
- [ ] Smoke test (§6) passed on staging, then on production.
- [ ] Security headers verified with `curl`; no CSP violations in the console.
- [ ] Official FEI grids re-verified before calling any exam format "verified"
      (roadmap: external blockers). Until then the UI labels them unverified.
- [ ] Privacy page reviewed by whoever is legally responsible for the service.
- [ ] CI green on the release PR (`.github/workflows/ci.yml`).
