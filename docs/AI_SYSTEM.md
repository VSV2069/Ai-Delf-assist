# AI System

The AI system has four independent parts:

1. **Conversation engine** (`src/ai/conversation`) — pure TypeScript that turns learner
   context into realtime session configuration and in-session instructions.
2. **Realtime transport** (`src/lib/realtime`) — WebRTC connection to the OpenAI
   Realtime API, or a WebSocket to the Google Gemini Live API (§12), behind one typed
   event stream.
3. **Session intelligence** (`src/ai/analysis`) — pause monitor, speech metrics,
   language-issue detection with transcription-uncertainty guard.
4. **Evaluation engine** (`src/ai/evaluation`) — learning feedback and exam scoring,
   evidence-based, structured outputs validated with Zod.

No module talks to a provider directly except the transport and the server-side
provider clients; everything else is deterministic and unit-tested.

---

## 1. Provider facts (verification record)

> The build environment blocks `platform.openai.com` / `developers.openai.com` /
> `api.openai.com`. On 2026-11-28 the facts below were verified against the official
> SDK packages `openai@7.65.0` (types generated from the OpenAPI spec) and
> `@openai/agents-realtime@0.22.0`, plus search excerpts of the official docs.
> **Day 7 re-verification (2026-11-28):** the docs hosts are still blocked, so every
> fact used by the transport was re-checked in the SDK _source and types_ (not
> memory): `resources/realtime/client-secrets.d.ts`, `calls.{d.ts,js}`,
> `realtime.d.ts`, `core/error.d.ts`, `internal/multipart-encoding.js`. Field names are
> enforced at compile time (`src/lib/realtime/openai-session.ts` is typed with
> `ClientSecretCreateParams`; `events.test.ts` asserts the SDK event types are
> assignable to our Zod schemas; fixtures use `satisfies RealtimeServerEvent[]`).
> **Still open:** a live call with a real key (blocked here), and logprob support for
> `gpt-transcribe` (handled either way: no logprobs ⇒ confidence "unknown", never "high").

### Ephemeral client secret (server)

`POST https://api.openai.com/v1/realtime/client_secrets` with
`Authorization: Bearer $OPENAI_API_KEY`.

```jsonc
{
  "expires_after": { "anchor": "created_at", "seconds": 120 }, // SDK: 10–7200, default 600
  "session": {
    "type": "realtime",
    "model": "gpt-realtime-2.1",
    "instructions": "…composed by the engine…",
    "include": ["item.input_audio_transcription.logprobs"],
    "audio": {
      "input": {
        "noise_reduction": { "type": "near_field" },
        "transcription": { "model": "gpt-transcribe", "language": "fr" },
        "turn_detection": {
          "type": "semantic_vad",
          "eagerness": "low",
          "create_response": true,
          "interrupt_response": true,
        },
      },
      "output": { "voice": "marin", "speed": 1.0 },
    },
  },
}
```

Response: `{ value: "ek_…", expires_at: <epoch s>, session: {…} }`. A started session
keeps running after the secret expires. The voice cannot change after the first
audio response. Per the SDK docs a secret "can be used to create multiple sessions
until it expires", so we mint it with a **120 s** TTL, use it once immediately, and mint
a new one for every reconnect.

### WebRTC (browser)

`RTCPeerConnection` + data channel **`oai-events`** + mic track → SDP offer →
`POST https://api.openai.com/v1/realtime/calls` (`Content-Type: application/sdp`,
`Authorization: Bearer ek_…`) → SDP answer (`Location` header carries the call id).
Events are JSON over the data channel. This is exactly what the SDK's
`client.realtime.calls.create({ sdp })` sends: with only `sdp` in the body,
`encodedMultipartFormRequestOptions(…, "sdp")` posts the raw offer as
`application/sdp` with `Accept: application/sdp` (verified in `calls.js` /
`multipart-encoding.js`). We call `fetch` directly instead of bundling the SDK in the
browser. The session is fully configured by the client secret, so the client sends no
`session.update`; it is ready once the data channel opens (events are ordered).

### Models

| Purpose               | Default                                         | Notes                                                                                                                                                                |
| --------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Speech-to-speech      | `gpt-realtime-2.1` (`OPENAI_REALTIME_MODEL`)    | `gpt-realtime` / `gpt-realtime-mini*` are **deprecated, shutdown 2027-01-20** — do not use. `gpt-realtime-2.1-mini` is the cost option.                              |
| Input transcription   | `gpt-transcribe` (`OPENAI_TRANSCRIPTION_MODEL`) | `whisper-1`, `gpt-4o-transcribe`, `gpt-4o-mini-transcribe` deprecated (shutdown 2027-02-26). Logprob support for `gpt-transcribe` is **UNVERIFIED** — test on Day 7. |
| Voice                 | `marin` (`OPENAI_REALTIME_VOICE`)               | SDK recommends `marin` / `cedar`.                                                                                                                                    |
| Analysis & evaluation | set on Day 9 (`OPENAI_ANALYSIS_MODEL`)          | Choose from the live model list with structured-output support.                                                                                                      |
| Text-to-speech (C2)   | `gpt-4o-mini-tts` (`OPENAI_TTS_MODEL`), `cedar` | Verified in `resources/audio/speech.d.ts` (Day 15): `SpeechModel` lists it; `input` ≤ 4096 chars; `instructions` supported; `response_format` mp3. Not run live.     |

### Server events used

| Concern                   | Events                                                                                                                                           |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Lifecycle                 | `session.created`, `session.updated`, `error`, `rate_limits.updated`                                                                             |
| Learner VAD               | `input_audio_buffer.speech_started`, `input_audio_buffer.speech_stopped`, `input_audio_buffer.committed`, `input_audio_buffer.timeout_triggered` |
| Learner transcript        | `conversation.item.input_audio_transcription.delta` / `.completed` / `.failed`                                                                   |
| Teacher transcript        | `response.output_audio_transcript.delta` / `.done`                                                                                               |
| Teacher playback (WebRTC) | `output_audio_buffer.started` / `.stopped` / `.cleared`                                                                                          |
| Responses                 | `response.created`, `response.done` (status `cancelled` after barge-in)                                                                          |
| Items                     | `conversation.item.added` / `.done`, `conversation.item.truncated`                                                                               |

Client events: `session.update`, `conversation.item.create`, `response.create`
(`conversation: "none"` for out-of-band responses), `response.cancel`,
`output_audio_buffer.clear`, `conversation.item.truncate`.

**Interruption:** on learner barge-in send `response.cancel` → `output_audio_buffer.clear`,
then `conversation.item.truncate` to the audio actually played so the model's context
matches what the learner heard. With `interrupt_response: true` the server also cancels.
Whether the server emits `conversation.item.truncated` after a _manual_
cancel + clear over WebRTC is **UNVERIFIED** — check in the first live test (Day 9); if
not, send `conversation.item.truncate` with the played duration.

**`response.instructions` replaces the session instructions** for that response
(SDK: "the default system instructions … prepended to model calls"). Steering notes are
therefore sent as a `system` message item (`conversation.item.create`) followed by a
plain `response.create`, so the teacher's level and mode rules always stay in force.

### Realtime transport implementation (Day 7)

| Module                                   | Responsibility                                                                                                                                                         |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/realtime/openai-session.ts`     | `SessionPlan` → SDK-typed `ClientSecretCreateParams` (logprobs, near-field noise reduction, French transcription + keywords, semantic VAD, voice, speed)               |
| `src/server/realtime.ts`                 | `mintRealtimeCredentials`: own session in `created`/`active` → `requireOpenAI()` (503 naming `OPENAI_API_KEY`) → rate limit → context → plan → SDK call → safe DTO     |
| `POST /api/realtime/client-secret`       | same-origin + auth + Zod body; returns `{ clientSecret, expiresAt, model, engineVersion, plan: { speechSpeed, pauses } }` — never the API key or instructions          |
| `src/lib/realtime/events.ts`             | Zod schemas for the 17 consumed server events; unknown types are "ignored", malformed ones "invalid" (counted, never thrown)                                           |
| `src/lib/realtime/transcript.ts`         | pure reducer: learner/teacher turns, partial → final, interrupted teacher turns, failed transcriptions, ASR confidence                                                 |
| `src/lib/realtime/logprobs.ts`           | token logprobs → word confidence (min token p) and low-confidence character spans (threshold 0.5, to calibrate on Day 14); decodes split UTF-8 (é, ç)                  |
| `src/lib/realtime/connection.ts`         | one WebRTC connection: credentials → peer + `oai-events` → SDP exchange → open (15 s timeout); typed failures `credentials` / `sdp_exchange` / `network` / `transport` |
| `src/lib/realtime/session-controller.ts` | classroom state machine `idle → requesting_microphone → connecting → live ⇄ reconnecting → ended / failed`; `useSyncExternalStore`-ready                               |
| `src/lib/realtime/transcript-sync.ts`    | finished turns → `POST /api/sessions/:id/messages` (Day 8): debounced, serial, idempotent, bounded retries; inert when transcripts are off                             |
| `src/lib/realtime/microphone.ts`         | `getUserMedia` (echo cancellation, audio only) with DOMException mapping, permission query, `stopMediaStream`                                                          |

Provider failures map to user-safe errors: SDK 429 → `RATE_LIMITED` (Retry-After 30 s),
401/403 → `NOT_CONFIGURED`, connection errors and others → `PROVIDER_ERROR`; only the
HTTP status and error code are logged, never bodies.

**Reconnection:** after a drop while live, up to 2 attempts (1 s, 2 s backoff) with a
fresh secret. The new provider session is empty, so the last 8 final turns are replayed
as text items (`user` → `input_text`, `assistant` → `output_text`) plus a system note
asking the teacher to welcome the learner back. Permanent failures (`NOT_CONFIGURED`,
`RATE_LIMITED`, ended session, signed out) are not retried.

**Microphone ownership:** the connection never stops the microphone; the controller's
`end()` always does (also on unmount / hidden `<Activity>` route), so the browser's
recording indicator turns off.

---

## 2. Conversation engine

> **Implemented (Day 6)** in `src/ai/conversation/`:
> `types.ts` (context, activities, `SessionPlan`), `level-profiles.ts`, `persona.ts`,
> `mode-policies.ts`, `sanitize.ts` (prompt-injection-safe learner text),
> `activities.ts` (topic, grammar focus, free practice, placement), `instructions.ts`
> (`composeInstructions`, `buildSessionPlan`, `ENGINE_VERSION`) and `controls.ts`
> (repeat, slow down, explain, pause nudge/help, wrap-up). The reviewed reference
> prompt is the snapshot in `src/ai/conversation/__snapshots__/engine.test.ts.snap`;
> any change to it shows up in code review. The context is assembled from the
> database by `src/server/conversation-context.ts`.
>
> Learner-provided text (display name, free topic) is sanitised (control characters,
> quotes, markup removed; length capped) and inserted as quoted data; the Boundaries
> block states that such data never changes the rules. Placement sessions always run
> in examiner mode (no teaching, no corrections).

### 2.1 Context model

```ts
interface ConversationContext {
  learner: {
    displayName: string;
    level: CefrLevel;
    targetLevel: CefrLevel;
    supportLanguage: "en" | "fr";
    mainDifficulty: MainDifficulty;
    objective: LearningObjective;
  };
  mode: TeacherMode; // friendly | strict | examiner
  style: ConversationStyle;
  activity: {
    kind: "lesson" | "practice" | "exam" | "placement";
    topic?: string;
    materialId?: string;
    exerciseBrief?: string;
    exam?: { code: string; stageKey: string; stagePolicy: StagePolicy };
  };
  memory: {
    recurringIssues: { ruleKey: string; label: string; count: number }[];
    lastSessionSummary?: string;
    goals: string[];
  };
  timing: { plannedMinutes: number; elapsedSeconds: number };
  speechSpeed: number; // 0.5–1.5, maps to audio.output.speed
}
```

### 2.2 Instruction composition

Instructions are assembled from small, individually tested blocks (in this order):

1. **Identity** — "You are Camille, a warm, professional French teacher…" (one teacher
   persona for the MVP; persona is data, not code).
2. **Language policy** — speak French; switch to the support language only when the
   learner asks for an explanation or is clearly lost, then return to French.
3. **Level profile** — from the table below.
4. **Mode policy** — friendly / strict / examiner rules.
5. **Activity brief** — topic, exercise or exam stage script.
6. **Memory** — up to 3 recurring issues to weave in naturally (never lecture).
7. **Turn discipline** — one question at a time, ≤ 2–3 sentences per turn at A1–B1,
   wait for the learner, encourage elaboration (« Pouvez-vous développer avec un exemple ? »).
8. **Safety & honesty** — stay on language learning, never claim to be human, never
   claim official exam authority.

### 2.3 CEFR adaptation profiles

| Level | Teacher speech                | Sentence length | Vocabulary & grammar scope                        | Correction style                     |
| ----- | ----------------------------- | --------------- | ------------------------------------------------- | ------------------------------------ |
| A1    | slow (speed 0.85), very clear | 5–8 words       | present tense, everyday nouns, _être/avoir/aller_ | recast + 1 short tip, often          |
| A2    | slowish (0.9)                 | 6–10 words      | passé composé, futur proche, routines             | recast, short explanations           |
| B1    | natural (1.0)                 | 8–14 words      | imparfait vs passé composé, connectors, opinions  | recast; explain recurring errors     |
| B2    | natural (1.0)                 | up to 20 words  | subjonctif, hypotheses, argument structure        | targeted, after the learner finishes |
| C1    | natural/fast (1.05)           | complex         | nuance, register, idioms, abstract topics         | precise, sparse, register-focused    |
| C2    | native pace (1.1)             | unrestricted    | full range, implicit meaning                      | only meaningful slips; stylistics    |

The learner's `speech_speed` preference multiplies the profile speed (clamped 0.5–1.5);
the **Slow down** control lowers it for the rest of the session via `session.update`.

### 2.4 Modes

|               | Friendly                        | Strict                                       | Examiner                                  |
| ------------- | ------------------------------- | -------------------------------------------- | ----------------------------------------- |
| Corrections   | gentle, during the conversation | after the learner's turn, explicit           | **none** during the exam                  |
| Hints         | yes                             | minimal                                      | **none**                                  |
| Follow-ups    | supportive                      | demanding, asks for justification and length | as the exam procedure prescribes          |
| Interruptions | never mid-sentence              | never mid-sentence                           | only to manage time, as an examiner would |
| Tone          | warm                            | professional, exacting                       | neutral, courteous                        |
| Explanations  | on request + when useful        | on request                                   | deferred to the report                    |

### 2.5 In-session controls

| Control             | Mechanism                                                                                                                           |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Repeat question     | ✅ system note from `controlInstruction("repeat_question")` + `response.create` (mode-aware: examiner repeats verbatim)             |
| Slow down           | ✅ `session.update` (`{ type: "realtime", audio: { output: { speed } } }`, SDK-typed) → ×0.85, floor 0.6; persisted for the session |
| Request explanation | ✅ system note from `controlInstruction("explain")` + `response.create` — support language, then back to French (not in examiner)   |
| Subtitles           | UI only (transcript overlay on the stage)                                                                                           |

---

## 3. Pause detection

Pauses are measured client-side from VAD and playback events, so no audio leaves the
browser for this purpose.

**States:** `teacher_speaking` → `awaiting_learner` → `learner_speaking` → `learner_paused` → …

| Situation                        | Trigger                                                                     | Action                                                                          |
| -------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Natural pause mid-answer         | `speech_stopped` then `speech_started` within the semantic-VAD window       | nothing (counted in fluency metrics if > 3 s)                                   |
| Learner hasn't started answering | `awaiting_learner` for `pause_nudge_seconds` (default 8 s)                  | one gentle, level-adapted nudge: « Prenez votre temps. Vous pouvez continuer. » |
| Extended silence                 | `awaiting_learner` for `pause_help_seconds` (default 20 s)                  | offer help: rephrase, give an example, or switch to an easier question          |
| Short answer                     | completed turn < level threshold (e.g. < 6 words at B1) and mode ≠ examiner | the model is instructed to ask for elaboration                                  |
| Examiner mode                    | same timers                                                                 | neutral prompts only (« Prenez votre temps. »), never hints                     |

Rules: never trigger while the teacher is speaking or while a response is in flight;
at most one nudge per silence; thresholds are configurable per user
(`user_preferences`) and per exam stage (preparation phases disable nudges).

Metrics recorded: long pauses (> 3 s inside a turn), longest pause, response latency
(teacher stops → learner starts), nudges given.

**Implemented (Day 9):** `src/ai/analysis/pause-monitor.ts` (pure reducer +
`duePauseAction`), driven by `RealtimeSessionController` from `response.created/done`,
`output_audio_buffer.started/stopped/cleared` and `input_audio_buffer.speech_*` with the
browser clock (checked every 500 ms while live). The classroom turns an action into a
note with `controlInstruction("pause_nudge" | "pause_help")`. Our own nudge's reply
continues the same silence, so help still comes at `pause_help_seconds` from the
original question. Metrics → `computeSpeechMetrics()` → `speech_analytics` on completion.

---

## 4. Language analysis

- Source text = final learner transcripts. Each transcript carries ASR confidence when
  available (logprobs). **Low-confidence spans are excluded from error detection** and
  shown as "we may have misheard this" — never as a mistake. **Turns without logprobs
  have unknown confidence** (`lowConfidenceSpans: null`): they can be quoted as evidence
  but never produce a mistake (`isSafeToCorrect()` in `src/ai/evaluation/quotes.ts`),
  live or in the report.
- **Live notes (Day 16):** `src/ai/analysis/turn-analysis.ts` (`TURN_ANALYSIS_VERSION`).
  After each finished learner turn with known confidence (≥ 4 words) the classroom posts
  it once to `/api/sessions/:id/analyze-turn` (lessons only — 409 for exams/examiner
  mode; rate limit 240/h). Call: `responses.parse({ model: OPENAI_LIVE_ANALYSIS_MODEL ??
analysis model, text.format: zodTextFormat(turnAnalysisModelSchema, "turn_analysis"),
reasoning: { effort: "minimal" } (in the SDK's `ReasoningEffort`), max_output_tokens:
800, store: false })`. Validation keeps ≤ 2 notes with confidence ≥ 0.7 whose original
  words are clearly heard; rule keys normalised to the controlled vocabulary
  (`src/domain/language-rules.ts`). Notes are shown, not stored.
- **Stored mistakes** come only from the validated end-of-lesson report (§5.1) into
  `grammar_errors`, which feeds the weakness tracker (`src/domain/weaknesses.ts`) and the
  teacher's memory of recurring issues.
- **Targeted practice:** a practice session may carry `focus_rule_key` (controlled
  vocabulary only, validated in the schema and the DB); the engine composes a
  `rule_practice` activity — questions that elicit the structure, recasts, one tip, no
  lecture.
- **Pronunciation:** text transcripts cannot judge pronunciation (reports keep
  `pronunciation: "not_assessed"`). See §4.3 for the audio-aware impressions.

---

## 5. Evaluation engine

Two separate evaluators with separate prompts, schemas and storage:

|            | Learning feedback                                                   | Exam scoring                                                                               |
| ---------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Table      | `session_reports`                                                   | `exam_evaluations`                                                                         |
| Dimensions | fluency, grammar, vocabulary, pronunciation, coherence, interaction | the level's official grid criteria (from the exam definition)                              |
| Scale      | descriptive band relative to the learner's level                    | official performance levels and points                                                     |
| Evidence   | ≥ 1 transcript quote per rated dimension                            | ≥ 1 quote per criterion; otherwise `score: null` + "insufficient evidence"                 |
| Output     | strengths, improvements, recommended next activity                  | total (null if any criterion unscored), strengths, weaknesses, recommendations, disclaimer |

Determinism & transparency: temperature low, versioned prompts (`engine_version`),
the model id stored with every report, evidence quotes validated to be substrings of
the stored transcript (quotes that do not match are discarded).

The UI always shows: _"Practice results are generated by AI to help you prepare. They
are not official DELF or DALF results."_

### 4.1 Exam examiner (Day 13)

`src/ai/exam/instructions.ts` (`EXAM_ENGINE_VERSION`, reviewed snapshot): one realtime
session per exam; the instructions carry the whole test (each task's purpose and the
scenario's material) and strict examiner conduct — no praise, corrections, hints or
teaching, neutral silence phrases only, repeat verbatim, French only, never announce a
score. The client starts tasks 2+ with `stageStartNote()` and ends with `EXAM_END_NOTE`;
pauses use the examiner variants of `controlInstruction` with later thresholds
(≥ 10 s / ≥ 25 s). Evaluation against the grid: §5.2.

### 4.2 C2 audio document (Day 15)

The DALF C2 candidate first hears an audio document twice. Scenarios store only an
original practice script (≤ 4096 chars, schema-enforced). `POST
/api/sessions/:id/exam-audio` (`src/server/exam-audio.ts`) reads it with
`client.audio.speech.create({ model, voice: "cedar", input, instructions, response_format:
"mp3" })` — a different voice from the examiner — only while the attempt is in progress
and before the examiner connects (409 afterwards), rate-limited (`examAudio`, 6/h).
The browser receives audio only, never the script; the UI labels it "AI voice · original
practice script — not an official recording". The client fetches once per session
(deduplicated) and plays it from the start each time, without pause or seek. The
examiner instructions include the script so the compte rendu can be followed.

### 4.3 Pronunciation impressions (Day 17) — provider decision

- **Decision:** use the realtime model's own audio perception (it hears the learner in
  the WebRTC session), on request, out of band. Rejected for now: a scored phoneme-level
  service (e.g. Azure Pronunciation Assessment) — it needs raw audio on our server (the
  browser streams audio directly to OpenAI today), a new provider key and consent flow,
  and could not be verified here. Recorded in TECHNICAL_ARCHITECTURE §11.
- **Call (verified in `resources/realtime/realtime.d.ts`, `RealtimeResponseCreateParams`):**
  `response.create` with `conversation: "none"` (out-of-band, adds nothing to the
  conversation), `output_modalities: ["text"]`, `metadata: { purpose:
"pronunciation_review" }`, `instructions` (this response only — the teacher's spoken
  turns keep the session instructions), `max_output_tokens: 600`; no `input`, so the
  default conversation (including the learner's audio) is the context. The reply is read
  from `response.done` → `response.output[].content[].text`; `RealtimeResponse` documents
  `metadata` and a null `conversation_id` for out-of-band responses.
- **Validation** (`src/ai/analysis/pronunciation.ts`, `PRONUNCIATION_VERSION`): JSON only;
  ≤ 3 observations, each about a word that appears in the learner's transcript; focus from
  a fixed list; no scores; otherwise "couldn't give feedback". Shown labelled as the
  teacher's impression, not stored, never in exams. **Not verified live:** how reliable the
  model's judgement is.

### 5.1 Learning feedback v1 (Day 9)

- Engine: `src/ai/evaluation/learning-feedback.ts` (`FEEDBACK_ENGINE_VERSION`, reviewed
  snapshot in `__snapshots__/`). Input: level, target, mode, activity, support language,
  turns with low-confidence spans marked `⟦…⟧`. The transcript is declared as data.
- Call: `client.responses.parse({ model, instructions, input, text: { format:
zodTextFormat(feedbackModelSchema, "learning_feedback") }, reasoning: { effort: "low" },
max_output_tokens: 6000, store: false })` → `output_parsed`. Verified in the SDK
  (`helpers/zod` accepts Zod 4 via `_zod.output`; `lib/ResponsesParser.js` parses
  `output_text` of completed responses; `store`, `reasoning`, `max_output_tokens` in
  `ResponseCreateParamsBase`). The model schema has no length constraints (strict
  structured outputs); limits are applied in `validateFeedback()`.
- Model: `OPENAI_ANALYSIS_MODEL`, default `gpt-5.5` (present in the SDK's model list;
  **UNVERIFIED** against the live list — check before launch).
- Validation before storage: quotes must be substrings of learner turns
  (typography-insensitive); a band without valid evidence becomes
  `insufficient_evidence` and loses its comment; corrections need confidence ≥ 0.6, must
  quote clearly heard text (never overlapping an unclear span), are deduplicated and
  capped at 6; unknown rule keys become `other.<category>`; pronunciation is always
  `not_assessed`. Fewer than 15 learner words → honest empty report, no model call.
- Storage (secret-key client): `session_reports` (`metrics` jsonb = `reportMetricsSchema`
  v1) and `grammar_errors`. Transcripts off → turns come from the request, are used once,
  and no evidence quotes are stored.

### 5.2 Exam scoring v1 (Day 14)

- Engine: `src/ai/exam/evaluation.ts` (`EXAM_FEEDBACK_ENGINE_VERSION`, reviewed snapshot).
  Turns are segmented by task with the `fromSequence` recorded in each stage timing;
  the request lists the definition's criteria (pronunciation excluded) with their level
  labels as indices, the transcript grouped under `[Task n — …]` headings, unclear spans
  in `⟦…⟧`, and tasks not reached. The transcript is declared as data.
- Call: same verified `responses.parse()` call as §5.1 with
  `zodTextFormat(examEvaluationModelSchema, "exam_evaluation")`, `store: false`.
- Validation (`validateExamEvaluation`): only the definition's criteria, in its order;
  points = the rubric level's points (never the model's); a rating needs ≥ 1 clearly
  heard quote from the learner — from that task for task criteria — otherwise
  `insufficient_evidence` with no justification; < 12 learner words in a task →
  insufficient; task not started → `not_reached`; `phonologie` → `not_assessable`;
  levels-only rubrics → levels, no points. Fewer than 30 learner words → no model call.
- Score: `total_score` only when every criterion is rated with points (so in practice
  null while pronunciation is not assessable); `examScoreSummary()` gives the labelled
  partial estimate shown in the report and history.
- Storage (secret-key client): `exam_evaluations` (`criteria` = `storedCriteriaSchema`,
  `rubric_version` = `<definition rubric version>/<engine version>`).

---

## 5.4 Learning Center AI (Day 19)

- **Recordings:** `POST /api/learn/audio` reads a published listening script or a
  pronunciation set (`pronunciationScript()`: pairs, then sentences) with the same verified
  `audio.speech.create` call as §4.2 (`src/server/tts.ts`), style instructions per kind,
  rate limit `learnAudio` 30/h. Labelled "AI voice · original practice script".
- **Writing feedback** (`src/ai/evaluation/writing-feedback.ts`, `WRITING_FEEDBACK_VERSION`):
  `responses.parse` with `zodTextFormat(writingModelSchema, "writing_feedback")`,
  `store: false`. Validation: only the task's criteria (by index); met/partly need a quote
  from the text, "not met" may be an absence; corrections must be the learner's exact words
  (typed text, so spelling is in scope), confidence ≥ 0.6, ≤ 8; word count and length note
  computed locally. Fewer than 15 words → no model call. Not stored; no grade.
- **Practice test banks (2026-12-01):** 50 original tests per area (reading, listening,
  writing) across A1–C2, written for this app (`src/content/*-bank-*.ts`). Reading and
  listening answers are checked on the device; their answer keys and the writing model
  answers are closed disclosures the learner opens. Model answers are **not** part of the
  writing-feedback prompt (only `taskFr` and the criteria are), so feedback judges the
  learner's own text, never a comparison with a "right" answer.

## 5.5 Camera observations (Day 18) — removed 2026-12-01

> **Removed at the owner's request.** The app no longer uses the camera at all (no
> self-view, no worker, no consent toggle; `Permissions-Policy: camera=()`). The record
> below is kept for history; MediaPipe is now only a development dependency of the
> offline portrait-landmark tool (§6.2).

- **Library (verified in `@mediapipe/tasks-vision@1.2.3` `vision.d.ts`):**
  `FilesetResolver.forVisionTasks(basePath, useModule)`, `FaceLandmarker.createFromOptions(
fileset, { baseOptions: { modelAssetPath, delegate: "CPU" }, runningMode: "VIDEO", numFaces:
1, outputFaceBlendshapes: false, outputFacialTransformationMatrixes: false })`,
  `detectForVideo(ImageBitmap, timestamp).faceLandmarks` (478 normalised points incl. irises),
  `close()`. Model `face_landmarker.task` (float16/1, Apache-2.0, SHA-256 pinned in the
  vendor script). The bundle's loader uses `importScripts` in classic workers and dynamic
  `import()` in module workers; we pick the matching Wasm build at runtime.
- **Telemetry:** the runtime POSTs usage logs to `https://odml.pa.googleapis.com/v1/log`
  (found in E2E). The worker blocks every non-same-origin `fetch`/XHR
  (`src/lib/media/same-origin-guard.ts`).
- **Features** (`frameFeatures`): face present; box touching the frame edge; head turned
  (nose offset > 45 % of half face width); eyes away (iris ratio outside 0.3–0.7); lip gap
  ÷ face height. Aggregated by `addSample` (2/s) into shares; `summarize` needs ≥ 20 samples;
  lip movement needs ≥ 10 speaking samples. **Never** expressions, emotions, attention,
  honesty or personality; never used for scoring or exams.

## 6. Avatar & voice synchronisation

The OpenAI remote audio track is the single voice source. It plays through an
`<audio>` element and is also handed to the avatar provider:

- **Fallback (default):** illustrated teacher animated from the audio level
  (WebAudio `AnalyserNode`) — labelled "Illustrated teacher".
- **Simli:** `listenToMediastreamTrack(track)`; `ClearBuffer()` on barge-in.
- **Tavus (alternative):** echo mode via Daily `conversation.echo` interactions with
  base64 PCM; incompatible with Tavus perception features.

When a realistic avatar renders its own audio, the `<audio>` element is muted to avoid
double playback.

### 6.1 Implementation (Day 11)

| Renderer                          | When                                                             | Notes                                                                                                                                                                                                                                                                                                                                                                                                        |
| --------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Animated 3D teacher** (default) | `AVATAR_PROVIDER=none` (or Simli not fully configured, or Tavus) | Original stylised character drawn with Three.js 0.187 in the browser (`src/lib/avatar/three-teacher.ts`), lazy-loaded. Mouth from the RMS loudness of the teacher's remote stream (Web Audio analyser, not connected to the speakers, nothing recorded), fast-attack/slow-release smoothing, natural blinks, gentle idle head motion disabled with `prefers-reduced-motion`. Labelled "Animated 3D teacher". |
| **Illustration**                  | WebGL unavailable / renderer failure                             | `TeacherPortrait`, labelled "Illustrated teacher".                                                                                                                                                                                                                                                                                                                                                           |
| **Simli**                         | `AVATAR_PROVIDER=simli` + `SIMLI_API_KEY` + `SIMLI_FACE_ID`      | Labelled "AI video avatar". Falls back to the 3D teacher on any failure or after 20 s without `start`.                                                                                                                                                                                                                                                                                                       |

**Simli verification record (2026-11-29).** `docs.simli.com` and `api.simli.ai` are
blocked in the build environment, so the facts below come from the official
`simli-client@3.2.0` package (types and compiled source), not memory:
`generateSimliSessionToken({ config, apiKey })` = `POST {base}/compose/token` with header
`x-simli-api-key` and the config as JSON → `{ session_token, warnings }`;
`generateIceServers(apiKey)` = `GET {base}/compose/ice` (falls back to Google STUN);
`new SimliClient(session_token, videoEl, audioEl, iceServers, logLevel, "livekit")`,
`start()`, `stop()`, `listenToMediastreamTrack(track)`, `ClearBuffer()`, events `start`,
`error`, `startup_error`, `speaking`, `silent`. Base `https://api.simli.ai`. We call the two
REST endpoints from our server (`POST /api/avatar/session`, rate-limited, own active
session only), so the API key never reaches the browser; the browser SDK receives only the
session token. The adapter is type-checked against the SDK class. **Not yet run live** — a
real Simli key and network access are needed; until then it is "implemented, unverified".

Tavus echo mode is **not implemented** (it needs the Daily SDK and audio re-encoding);
`AVATAR_PROVIDER=tavus` uses the built-in teacher and `/setup` says so.

### 6.2 Photoreal portrait teacher (engine ready, waiting for the portrait)

Owner request: a realistic human teacher whose mouth opens and closes with the voice. The
reference the owner showed (a Gaussian-splat demo) has no licence and uses pre-recorded
timings, so it is not used. Instead:

- **Portrait:** an AI-generated image of a **fictional** person (never a real one), made
  by the owner. `npm run avatar:landmarks -- <image> camille` crops it, encodes WebP and
  finds the face landmarks offline with MediaPipe Face Landmarker in headless Chromium
  (same verified API as §5.5), writing `public/avatar/camille.{webp,json}`. Nothing of
  this runs in the learner's browser except the image and the rig.
- **Renderer** (`src/lib/avatar/portrait-teacher.ts`, WebGL 1): one fragment shader warps
  the photo — jaw drop with an inner-mouth cavity, blinks, brow lift on stressed syllables,
  a slight smile while listening, gentle head motion (off with reduced motion). Driven by
  the teacher stream's loudness and spectrum (`AnalyserNode`, not connected to the
  speakers, nothing recorded); pure motion logic in `portrait-motion.ts` (unit-tested).
- **Label:** "AI-generated teacher — not a real person". Fallback chain:
  portrait → animated 3D teacher → illustration. Until the portrait files exist,
  `preferredAvatar()` stays on the 3D teacher.

---

## 12. Google Gemini provider (Live voice, reports, TTS)

One key (`GEMINI_API_KEY`) runs every AI feature when OpenAI isn't configured, or when
`AI_PROVIDER=gemini` forces it. `resolveAiProvider()` (`src/lib/env/server.ts`) picks the
provider: `auto` uses OpenAI when `OPENAI_API_KEY` is set, otherwise Gemini; a forced
provider whose key is missing is a 503 naming the variable — never a silent switch to the
other one. Pages gate on `isAiConfigured()`.

### 12.1 Verification record (2026-12-01)

Read with `curl` from the official docs (`ai.google.dev` → `aistudio.google.com/docs`),
not from memory: _Live API_ overview and capabilities guide, _Ephemeral tokens_, _Session
management_, _Live API – WebSockets API reference_, _Gemini 3.8 Live_ and _Gemini 3.8
Flash_ model pages, _Structured outputs_, _Text-to-speech_, _Pricing_, _Rate limits_,
_Gemini API Additional Terms_. Types and wire format from the official SDK
`@google/genai@3.6.1` (server dependency; its `Live.connect()` source gives the URL and
setup message, `Tokens.create()` the token request and field mask).

| Fact                                                                                                                                                                                                                                                                     | Source                                                      | Where used                                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Model `gemini-3.8-live` (stable): audio in/out, interleaved reasoning (no `thinkingLevel`), proactive audio always on, **affective dialogue removed**                                                                                                                    | model page, capabilities table                              | `GEMINI_DEFAULTS.liveModel`; we never set `enableAffectiveDialog`, `thinkingConfig` or `proactivity` |
| Input: raw 16-bit LE PCM, 16 kHz (`audio/pcm;rate=16000`); output 16-bit PCM 24 kHz                                                                                                                                                                                      | capabilities guide                                          | `pcm.ts`, worklet `public/worklets/pcm-capture.js`                                                   |
| `inputAudioTranscription` (`languageCodes`, `customVocabulary`) and `outputAudioTranscription`; transcripts carry **no confidence**                                                                                                                                      | WebSockets reference                                        | learner turns complete without logprobs ⇒ confidence unknown                                         |
| Automatic VAD; `silenceDurationMs` 500–800 ms recommended; barge-in = `serverContent.interrupted`                                                                                                                                                                        | capabilities guide                                          | `toGeminiLiveConfig()`: 1200 ms for low eagerness (learners pause), 800 ms otherwise                 |
| `clientContent` is appended to the conversation; `turnComplete: true` makes the model answer and interrupts generation                                                                                                                                                   | capabilities guide, migration notes                         | steering notes, greeting, history replay                                                             |
| Ephemeral token: `POST /v1beta/auth_tokens`, `uses` (default 1), `newSessionExpireTime` (default 60 s), `expireTime` (< 20 h), `liveConnectConstraints` + field mask lock the setup; client sends `access_token=` to `…GenerativeService.BidiGenerateContentConstrained` | ephemeral-tokens guide, SDK `Tokens.create`, `Live.connect` | `toGeminiTokenRequest()`, `geminiLiveUrl()`                                                          |
| Connections reset every ~10 min (`goAway`); `sessionResumption` handles are valid 2 h; audio-only sessions end at 15 min unless `contextWindowCompression` is set                                                                                                        | session-management guide                                    | `GeminiLiveConnection.resume()`, `contextWindowCompression: { slidingWindow: {} }`                   |
| Structured output: `responseMimeType: application/json` + `responseJsonSchema`; nullable = type array; `minLength`/`maxLength` ignored                                                                                                                                   | structured-output guide, SDK `GenerateContentConfig`        | `geminiStructuredGenerator()`, `toGeminiJsonSchema()`                                                |
| TTS: `interactions.create` with `response_format: {type: "audio"}`, `generation_config.speech_config: [{voice}]`, `speech_metadata` style; `store: false` = don't keep for later retrieval                                                                               | TTS guide, SDK interaction types                            | `geminiSynthesizer()` (WAV for the browser)                                                          |
| Prices (paid tier): Live audio in $0.005/min, out $0.018/min; free tier available                                                                                                                                                                                        | pricing page                                                | `docs/DEPLOYMENT.md`                                                                                 |

**Discrepancy noted:** the docs say ephemeral tokens work with `v1beta`; the SDK
3.6.1 prints a warning that they are "v1alpha only". We follow the docs
(`GEMINI_LIVE_API_VERSION = "v1beta"`, returned by the server with each token so it can be
changed in one place).

**Live verification status:** the token mint, report generation and TTS are HTTPS calls
and can be checked from the sandbox with a real key. **The Live WebSocket itself cannot be
opened from the build sandbox** (its proxy refuses WebSocket upgrades), so the voice
connection was verified in a real Chromium against a stand-in that follows the documented
protocol (`tests/e2e/gemini-live.spec.ts`, `tests/e2e/gemini-classroom.spec.ts`), and must
be confirmed once on the deployed site. Until then it is "implemented, verified against the
spec, not yet run against Google".

### 12.2 Security model (same guarantees as OpenAI)

- The browser gets only an `auth_tokens/…` name from `POST /api/realtime/client-secret`
  (same route, rate limit and ownership checks). One use, must start within 60 s,
  messages accepted for 90 min (resumption reuses it; a longer session mints a new one).
- The model, system instruction (teacher/examiner prompt + adapter notes), voice,
  transcription and turn-taking are **locked in the token** (`lockAdditionalFields:
["tools"]` ⇒ every field we set plus `tools`). The browser's setup carries only the model
  name and `sessionResumption`; the API ignores other fields for a constrained session.
- CSP: `connect-src` gains exactly `wss://generativelanguage.googleapis.com` (WebSocket
  only; every HTTPS Gemini call is server-side). The capture AudioWorklet is a same-origin
  static file (`script-src 'self'`).
- No audio is stored: worklet blocks are encoded, sent and dropped; teacher audio is
  played from memory. `close()` never stops the caller's microphone; the controller does.

### 12.3 Behaviour differences, handled honestly

| OpenAI feature                                    | Gemini Live                                           | What the app does                                                                                                                                                                                                      |
| ------------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ASR logprobs → low-confidence spans               | none                                                  | Learner turns have **unknown confidence**: they are quoted as evidence (exam ratings work), live notes don't run, and reports correct only verbatim multi-word phrases, labelled as an unverified transcript (§12.3b). |
| `system` conversation items                       | no system role                                        | Notes are user text prefixed `[Classroom note]`; the locked instructions say such text comes from the app and must not be read aloud.                                                                                  |
| `audio.output.speed`                              | no speed parameter                                    | The plan's speed is an instruction in the locked prompt; "Slow down" adds a pace note.                                                                                                                                 |
| `response.cancel`                                 | no cancel message                                     | Manual interrupt drops queued audio locally; the next note (`turnComplete`) interrupts generation server-side.                                                                                                         |
| Out-of-band text answers (`conversation: "none"`) | none                                                  | "How is my pronunciation?" is hidden for Gemini sessions (`snapshot.provider`).                                                                                                                                        |
| `store: false` on Responses                       | not used for `generateContent` (unverified parameter) | Privacy page states the provider's terms instead.                                                                                                                                                                      |

### 12.3a Turn-taking patience (owner feedback, 2026-12-01)

The first live run showed the tutor cutting long answers off with a new question. Two
causes, both fixed:

1. Gemini sends the learner's transcript late, so the pause monitor (which only knew the
   learner was speaking from transcript events) counted a long answer as silence and sent
   a nudge — and any `clientContent` with `turnComplete` interrupts. Now the Gemini
   transport runs a local loudness-only `VoiceActivityDetector` on the microphone blocks
   (≥ 200 ms of speech to start, 1.5 s of quiet to stop, ignored while the teacher's voice
   plays) and reports it through `onVoiceActivity` → pause-monitor `learner_started` /
   `learner_stopped`. Nudges only fire in `awaiting_learner`, never during or right after an
   answer. Nothing is recorded.
2. End-of-turn detection was too eager: `silenceDurationMs` is now 2000 ms (low
   eagerness) / 1600 ms (medium), both with `END_SENSITIVITY_LOW`, and the locked
   instructions tell the model to stay silent when an answer sounds unfinished and to build
   its reply on what the learner said.

### 12.3b Device-decided turns, report reliability, labelled mistakes (2026-12-01, second live run)

- **Turns:** Gemini's automatic VAD is disabled in the locked setup
  (`automaticActivityDetection: { disabled: true }`). The device sends `activityStart` when
  the local detector hears speech (with a 500 ms pre-roll so first syllables aren't lost;
  a louder bar while the teacher's voice plays, against echo), streams audio only during the
  learner's turn, and sends `activityEnd` after **10 s of silence** (`TURN_END_SILENCE_MS`,
  owner request), on **"I've finished"** (button + `f` shortcut, lessons and exams) or on
  mute. Docs: "Disable automatic VAD and send activityStart and activityEnd messages
  manually"; manual end thresholds should be ≥ 500 ms. Sending no audio between turns also
  avoids paying for silence.
- **Reports:** live logs showed `503` (model overloaded) from `gemini-3.8-flash` on the free
  tier. The SDK now retries 429/5xx twice (2 s → 12 s back-off, `HttpRetryOptions`), then the
  stable `gemini-3.5-flash-lite` (model page: structured outputs supported, read 2026-12-01)
  answers; the report records the model that really answered. A publishable/anon key put in
  `SUPABASE_SECRET_KEY` (live logs: `42501` on insert) is now reported as misconfigured.
- **Mistakes with Gemini:** corrections may come from unknown-confidence turns only when
  `unverifiedTranscript` is set (provider = Gemini), the phrase has ≥ 2 words and appears
  verbatim in what the learner said; flagged-unclear spans never count; the report says the
  transcript is unverified (`metrics.transcriptConfidence`). OpenAI turns without logprobs
  keep the strict rule. `FEEDBACK_ENGINE_VERSION` → `feedback-2026.12.1`.

### 12.4 Data use (Gemini API Additional Terms, read 2026-12-01)

- **Unpaid services** (free quota): Google uses inputs and outputs to provide, improve and
  develop its products; human reviewers may read them; "Do not submit sensitive,
  confidential, or personal information". **Paid services** (key in a Cloud project with
  active billing): not used to improve products; logged for a limited time for abuse
  detection.
- In the EEA, Switzerland and the UK only Paid Services may be offered to users.
- Users must be 18+; not for services directed at under-18s.

`GEMINI_BILLING` (`free` by default) drives the disclosure: on the free tier a notice is
shown before every lesson and simulation and on the privacy page
(`src/lib/env/ai-disclosure.ts`). Use the free tier for the owner's own testing; switch
the key's project to billing and set `GEMINI_BILLING=paid` before real learners use it.
