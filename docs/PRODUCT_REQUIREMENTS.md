# Product Requirements — DELF AI Examiner

**Tagline:** Learn French. Speak Confidently. Pass Your Exam.
**Category:** AI EdTech / language-learning SaaS · responsive web (desktop + mobile browsers)
**Interface language:** English · **Conversation language:** French, adapted to CEFR level

## 1. Vision

A virtual French teacher that looks and behaves like a real teacher in a live video
call. The learner opens the classroom, turns on the microphone (no camera is used) and
speaks French. The teacher listens, answers in real time at the learner's level,
notices mistakes, encourages longer answers, explains when useful, runs realistic
DELF/DALF speaking simulations and produces evidence-based reports while remembering
the learner's progress.

Two experiences:

1. **Learn French** — a personal tutor for speaking-first practice.
2. **Exam preparation** — a realistic DELF/DALF _production orale_ simulator.

## 2. Target users

| Persona                                                             | Need                                                                                         | Success looks like                                                            |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| **Exam candidate** (B1/B2 for university, residency or citizenship) | Realistic speaking practice under exam conditions, honest feedback against the official grid | Completes timed simulations, sees criterion-level evidence, knows what to fix |
| **Working professional** (A2–C1)                                    | Speaking confidence for meetings, interviews, relocation                                     | Regular short sessions, fewer long pauses, broader vocabulary                 |
| **Self-learner** (A1–B1)                                            | A patient partner who adapts to their level                                                  | Speaks more each week, recurring mistakes decline                             |

## 3. Product principles (non-negotiable)

1. Real functionality, never visual mock-ups pretending to work.
2. Every visible control performs a meaningful action.
3. Never simulate an AI integration silently. Missing providers are reported with the
   exact missing credential names; fallbacks are labelled as fallbacks.
4. Demo data is always labelled as demo data.
5. AI results are **never** presented as official DELF/DALF results.
6. The app does not use the camera (removed at the owner's request, 2026-12-01). If video
   ever returns: neutral observations only — no emotion, personality, honesty,
   intelligence or "confidence" inference, and never in exam scores.
7. Raw audio and video are not stored by default. Transcript storage is user-controlled.
8. Speaking quality and latency come before feature breadth.

## 4. Scope by surface

### 4.1 Landing page (public)

Hero ("Meet Your Personal AI French Teacher." + supporting text, CTAs **Start Learning**
→ sign-up and **Explore AI Classroom** → demonstration section), product introduction,
how it works, teacher demonstration area (scripted, labelled demo), learning features,
DELF/DALF preparation, progress tracking, pricing, FAQ, footer. Fully responsive.

### 4.2 Authentication

Sign up, sign in, sign out, password reset, email confirmation, protected routes,
persistent sessions (Supabase Auth, cookie-based SSR sessions).

### 4.3 Onboarding

Collect: current level, target level, learning objective, intensity, main difficulty,
preferred conversation style. Optional placement conversation. Stored in
`profiles`, `user_preferences`, `learning_goals`. The app is gated until complete.

### 4.4 Dashboard

Current & target CEFR level, learning streak, total speaking time, completed lessons,
recent sessions, performance indicators, weaknesses to improve, recommended next
lesson. Quick actions: Start AI Lesson, Start Exam Simulation, Practice Speaking,
Review Mistakes. **All values from the database**; empty states when there is no data.

### 4.5 AI Classroom (core)

Layout — **left:** teacher video/avatar, teacher name, speaking indicator, connection
status, subtle speaking animation · **right:** live transcript, learning assistant
(mistakes, vocabulary suggestions, speaking analytics) · **bottom:** microphone,
end session, subtitles, repeat question, slow down, request explanation, "I've finished".

- Works on desktop and mobile browsers.
- Clear microphone permission handling (prompt, denied, missing device, device in use).
- Modes:
  - **Friendly teacher** — supportive, conversational, constructive corrections,
    explains grammar and vocabulary, adapts complexity.
  - **Strict teacher** — demanding, asks for longer answers and follow-ups, does not
    interrupt, corrects after the learner finishes.
  - **Official examiner** — follows the selected exam format, neutral, no hints, no
    corrections during the exam.

### 4.6 Learning Center

Speaking (topic conversations) is the MVP priority. Grammar, vocabulary (flashcards
with spaced repetition), pronunciation, listening, reading and writing (AI feedback)
each ship with a genuinely functional set — no empty placeholder pages. Reading,
listening and writing each offer **50 original practice tests** across A1–C2; answers
(and writing model answers) stay hidden until the learner chooses to open them.

### 4.7 DELF/DALF Exam Center

Six levels, each with its own configuration (stages, timings, preparation, examiner
policy, rubric). Content is data-driven so scenarios can be added without code
changes. Timer shows preparation time, remaining time, current task and progress.
Original practice scenarios only.

### 4.8 Evaluation & reports

- **Learning feedback** (lessons): fluency, grammar, vocabulary, pronunciation,
  coherence, interaction — each with rationale and transcript evidence.
- **Exam scoring**: the level's official grid; per-criterion score, justification,
  evidence; strengths, weaknesses, recommendations; mandatory disclaimer.
- No arbitrary scores: if evidence is insufficient the criterion is reported as
  "not enough evidence" rather than guessed.

### 4.9 Progress & analytics

Speaking time over time, fluency, grammar, vocabulary, pronunciation trends, session
history, exam history, repeated mistakes, personal weakness tracker with targeted
practice recommendations. Charts render stored data only.

### 4.10 Settings & privacy

Defaults (teacher mode, support language, subtitles, speech speed), transcript storage
toggle, data retention period, export/delete data, delete account.

### 4.11 Pricing hypothesis (landing page)

| Plan       | Price       | Includes                                                                                                 |
| ---------- | ----------- | -------------------------------------------------------------------------------------------------------- |
| Découverte | €0          | 3 conversations/week (≤ 15 min), friendly mode, A1–B1, transcript + summary                              |
| Pro        | €19 / month | ≤ 10 h conversation/month, A1–C2, friendly + strict, detailed reports, weakness tracker, Learning Center |
| Exam Pass  | €39 / month | Pro + unlimited exam simulations, official-criteria practice reports                                     |

Billing is **not implemented** in the MVP; the page states that paid plans are not
on sale and every early-access account is free. Limits will be enforced only once
billing exists. Prices are a hypothesis to validate (realtime voice cost ≈ the main
variable cost).

### 4.12 Legal pages

`/privacy` and `/terms` describe the system as designed. Every claim there is a
product requirement (no raw audio storage, local-only video, transcript toggle,
retention control, deletion, RLS). Before public launch: legal review, a named legal
entity and a contact address must be added; update `/privacy` if any feature starts
sending audio to another provider (e.g. pronunciation scoring, Day 17).

## 5. AI teacher behaviour (summary)

Speaks French by default; adapts vocabulary and grammar to the learner's CEFR level;
asks one question at a time; listens before responding; keeps turns short; tracks
recurring mistakes; encourages elaboration; does not translate everything; explains in
the support language when asked; keeps conversation continuity across sessions.
Pause handling: brief pause → nothing; longer pause → gentle encouragement
(« Prenez votre temps. Vous pouvez continuer. »); extended silence → offer help.
Full specification: [AI_SYSTEM.md](./AI_SYSTEM.md).

## 6. Computer vision (removed 2026-12-01)

> Removed at the owner's request: the app no longer uses the camera. Kept for history.

Browser-only MediaPipe Face Landmarker. Possible measurements: face detected, face
position, head orientation, approximate gaze, mouth movement while speaking. Output is
neutral ("Your face was outside the frame for part of the session."). Never uploaded
continuously; never used for exam scoring; clear indicator and instant off switch.

## 7. DELF/DALF speaking formats (research record)

> **Verification status.** The build environment cannot reach
> `france-education-international.fr`. The data below was gathered on 2026-11-28 from
> search-indexed excerpts of FEI/CIEP pages and from copies of the examiner grids
> published by DELF DALF Suisse. It must be re-read from the official FEI PDFs before
> Day 12 ships. Items marked **UNVERIFIED** must not be presented as official.
> **Day 12 (2026-11-29):** encoded in `src/exams/definitions/*.json` with every item
> flagged `unverified`; FEI was still unreachable, so nothing was upgraded to verified.
> The marking grids in use since **September 2022** score each criterion on
> performance levels (not 0.5-point steps); older grids still circulate online and
> must not be used.

| Exam    | Speaking time | Preparation                                  | Tasks (official names)                                                                                                                    | Max |
| ------- | ------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | --- |
| DELF A1 | 5–7 min       | 10 min (tasks 2–3)                           | 1. Entretien dirigé (~1 min) · 2. Échange d'informations (~2 min) · 3. Dialogue simulé (~2 min)                                           | /25 |
| DELF A2 | 6–8 min       | 10 min (5 + 5, tasks 2–3)                    | 1. Entretien dirigé (~1 min 30) · 2. Monologue suivi (~2 min) · 3. Exercice en interaction (~3–4 min)                                     | /25 |
| DELF B1 | ~15 min       | 10 min (task 3 only)                         | 1. Entretien dirigé (2–3 min) · 2. Exercice en interaction (3–4 min) · 3. Expression d'un point de vue (5–7 min, from a trigger document) | /25 |
| DELF B2 | ≤ 20 min      | 30 min                                       | 1. Monologue suivi — argued point of view from a trigger document (5–7 min) · 2. Exercice en interaction / débat (10–13 min)              | /25 |
| DALF C1 | ~30 min       | 60 min                                       | 1. Exposé from a dossier of documents (~8–10 min) · 2. Entretien with the jury (~15–20 min)                                               | /25 |
| DALF C2 | ≤ 30 min      | 60 min (after hearing a ~14 min audio twice) | Combined _Compréhension et production orales_: 1. Compte rendu · 2. Développement personnel · 3. Débat avec le jury                       | /50 |

**Grid criteria (post-2022, from secondary copies):**

- **A1, A2, B1** — 6 criteria: one per task (0 / 1 / 2.5 / 4), _Lexique_ (0 / 1 / 3 / 5),
  _Morphosyntaxe_ (0 / 1 / 2.5 / 4), _Maîtrise du système phonologique_ (0 / 1 / 2.5 / 4).
  Phonology points at A1/A2 are **UNVERIFIED**.
- **B2** — 5 criteria at 0 / 1 / 3 / 5: monologue suivi, exercice en interaction,
  lexique, morphosyntaxe, système phonologique. The 5 × 5 split is **UNVERIFIED**
  (a 7 + 6 + 12 split also circulates and matches the pre-2022 grid).
- **C1** — likely 5 × 5 (exposé, entretien, lexique, morphosyntaxe, phonologie) — **UNVERIFIED**.
- **C2** — "/25 × 2 = /50"; criterion points **UNVERIFIED**.

Performance levels are labelled: _non répondu / insuffisant_, _en dessous du niveau
ciblé_, _<level>_, _<level>+_.

**Diploma rules:** A1–C1 — four tests × 25 = 100; pass requires ≥ 50/100 overall and
≥ 5/25 per test. C2 — two tests × 50; pass requires ≥ 50/100 and ≥ 10/50 per test.
Only FEI-accredited examiners in approved centres issue results. The simulator
always shows: _"Practice results are generated by AI to help you prepare. They are
not official DELF or DALF results."_

## 8. Out of scope for the MVP

Payments processing (pricing section is informational), native mobile apps, teacher
marketplace, group classes, offline mode, interface languages other than English,
written-exam simulation (compréhension écrite/orale, production écrite) beyond the
small Learning Center sets.

## 9. Definition of done (MVP)

1. Register and log in. 2. Configure learning profile. 3. Access dashboard.
2. Enter the AI classroom. 5. Activate the microphone. 6. Establish a real-time AI
   voice connection when configured. 7. Conduct a French conversation. 8. Display the
   transcript. 9. Detect meaningful speaking pauses. 10. Finish a session.
3. Generate a useful learning report. 12. Store session data securely.
4. Complete a B1 exam simulation. 14. Work on desktop and mobile browsers.
5. Critical tests pass. 16. Production build succeeds.

Missing external providers are documented with exact credential names and a labelled
development fallback; an unavailable feature is never reported as complete.
