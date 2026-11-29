# DELF AI Examiner

**Learn French. Speak Confidently. Pass Your Exam.**

An AI French teacher you talk to in a live video-style classroom, plus a realistic
DELF/DALF speaking-exam simulator with evidence-based reports.

> Status: **all 20 segments built; Day 12 stays 🟡** (official FEI grids not yet
> re-verified). Built:
>
> - the AI teacher's live voice classroom, with the labelled 3D teacher or Simli;
> - a DELF/DALF A1–C2 speaking-exam simulator with evidence-checked practice estimates;
> - live notes, a weakness tracker, progress charts and pronunciation impressions;
> - opt-in on-device camera observations;
> - a Learning Center covering seven skills;
> - an admin console.
>
> Day 20 added security headers and a CSP enforced across the whole E2E suite, a
> security audit and a deployment guide. **Live provider runs (OpenAI, Supabase hosted,
> Simli) have not happened yet**; see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) §6.
> See [docs/IMPLEMENTATION_ROADMAP.md](docs/IMPLEMENTATION_ROADMAP.md) for the plan and
> what works today.

## Try it locally (demo, no keys needed)

```bash
git clone https://github.com/vsv2069/ai-delf-assist.git
cd ai-delf-assist
git checkout claude/gifted-dirac-o1c04o   # until it is merged
npm install
npm run demo
```

Open http://localhost:3000 and sign in with **demo@example.com** / **DemoFrancais2026**.
You can also create new accounts; no email is sent.

- The demo runs the real app against the in-memory test stand-in, with a sample learner:
  history, mistakes, progress charts and admin access.
- Every page shows a **Demo mode** banner: the data is simulated, and nothing is stored after
  you stop it (Ctrl+C).
- Joining a live lesson needs a real OpenAI key. In the demo, the classroom explains this
  instead of faking a teacher.
- Needs Node.js ≥ 20.9. The first run downloads the on-device camera model, about 4 MB.

## Requirements

- Node.js ≥ 20.9 (developed on 22.x), npm 10+
- A Supabase project and an OpenAI API key with Realtime access (the app runs without them
  and reports what is missing)

## Quick start

```bash
npm install
cp .env.example .env.local   # fill in what you have; missing providers are reported, not faked
npm run dev                  # http://localhost:3000
```

`/setup` (development only) lists which providers are configured and exactly which
variables are missing. `/design-system` (development only) shows the design tokens
and components. Set `ENABLE_INTERNAL_TOOLS=true` at build time to expose both in a
production build.

## Database (Supabase)

1. Create a project at supabase.com and copy its URL, publishable key and secret key
   into `.env.local`.
2. Link and push the schema (requires the Supabase CLI, run through `npx`):
   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push            # applies supabase/migrations
   ```
3. Load the catalogue (speaking topics, grammar lessons, vocabulary) by running
   `supabase/seed.sql` in the Supabase SQL editor, or `npx supabase db reset --linked`
   on a fresh project (this wipes data).
4. In Authentication → URL configuration, set the site URL and add
   `<site>/auth/callback` and `<site>/auth/confirm` to the redirect URLs.
5. Recommended (links then work even when opened on another device): in
   Authentication → Email templates, point the links at the token-hash route:
   - Confirm signup: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/onboarding`
   - Reset password: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password`

   The default templates also work through `/auth/callback` (PKCE), but only in the
   browser where the request was made.

Local development and tests:

| Docker available                              | No Docker                                                                           |
| --------------------------------------------- | ----------------------------------------------------------------------------------- |
| `npx supabase start && npx supabase db reset` | `npm run db:reset` (throwaway PostgreSQL + compatibility shim)                      |
| `npx supabase test db`                        | `npm run test:db` (pgTAP; needs `pg_prove`, e.g. `apt install postgresql-16-pgtap`) |

Seed content lives in `src/content/*.ts`; regenerate `supabase/seed.sql` with
`npm run db:seed:generate`. Regenerate DB types with `npm run db:types`.

## Super admin (admin console)

The admin console lives at `/admin`. Everyone without the admin role gets a 404.

1. Sign up in the app with your own email (and confirm it).
2. In the Supabase dashboard → SQL editor, run once:
   ```sql
   update auth.users
   set raw_app_meta_data = raw_app_meta_data || '{"role": "admin"}'
   where email = 'you@example.com';
   ```
3. Sign out and sign in again (the role is added to your session token at sign-in).
   Open the account menu → **Admin console**.

What it shows: registrations (search, filters, status), sign-ups per day, onboarding
and activity counts, each learner's account metadata and session list, content
publishing, and an audit log of every admin action. It never shows transcripts,
reports or detected mistakes. Blocking and deleting accounts need
`SUPABASE_SECRET_KEY`; the read-only views work without it.

To revoke: `update auth.users set raw_app_meta_data = raw_app_meta_data - 'role' where email = '…';`
— access stops immediately (the database re-checks on every request).

## Scripts

| Script                                          | Purpose                                                  |
| ----------------------------------------------- | -------------------------------------------------------- |
| `npm run dev`                                   | Development server                                       |
| `npm run build` / `npm start`                   | Production build / serve                                 |
| `npm run check`                                 | Typecheck + lint + unit tests                            |
| `npm run test` / `test:watch` / `test:coverage` | Vitest                                                   |
| `npm run format`                                | Prettier                                                 |
| `npm run test:db` / `db:reset` / `db:types`     | Database tests / reset / types                           |
| `npm run test:e2e`                              | Playwright E2E (uses a mock auth server; no keys needed) |
| `npm run test:e2e:prod`                         | E2E against the production build + performance budgets   |
| `npm run test:e2e:all-browsers`                 | Adds Firefox/WebKit/iPhone (needs `playwright install`)  |

## Environment variables

See [.env.example](.env.example). Summary:

| Variable                                                                                                | Scope  | Needed for                             |
| ------------------------------------------------------------------------------------------------------- | ------ | -------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                                                                                  | public | auth redirects, metadata               |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`                                      | public | auth & database                        |
| `SUPABASE_SECRET_KEY`                                                                                   | server | writing AI results, account deletion   |
| `OPENAI_API_KEY`                                                                                        | server | realtime teacher, evaluation           |
| `OPENAI_REALTIME_MODEL`, `OPENAI_REALTIME_VOICE`, `OPENAI_TRANSCRIPTION_MODEL`, `OPENAI_ANALYSIS_MODEL` | server | optional overrides                     |
| `AVATAR_PROVIDER` (`none` \| `simli` \| `tavus`) + provider keys                                        | server | realistic avatar (fallback otherwise)  |
| `CSP_CONNECT_SRC_EXTRA`                                                                                 | build  | extra CSP hosts (e.g. Simli's LiveKit) |

## Documentation

- [Product requirements](docs/PRODUCT_REQUIREMENTS.md)
- [Technical architecture](docs/TECHNICAL_ARCHITECTURE.md)
- [Database schema](docs/DATABASE_SCHEMA.md)
- [AI system](docs/AI_SYSTEM.md)
- [Implementation roadmap](docs/IMPLEMENTATION_ROADMAP.md)
- [Testing strategy](docs/TESTING_STRATEGY.md)
- [Deployment guide & launch checklist](docs/DEPLOYMENT.md)

## Disclaimer

Practice results are generated by AI to help you prepare. They are not official DELF
or DALF results; only accredited exam centres can award diplomas.
