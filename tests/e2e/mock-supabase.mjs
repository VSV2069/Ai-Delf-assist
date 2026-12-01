// ─────────────────────────────────────────────────────────────────────────────
// Minimal in-memory stand-in for the Supabase Auth (GoTrue) and PostgREST
// endpoints the app calls during auth flows. E2E TESTS ONLY.
//
// It lets Playwright exercise the real application — server actions, cookie
// handling in src/proxy.ts, session refresh, the DAL — without a hosted
// Supabase project or Docker. Response shapes follow @supabase/auth-js:
// sessions have access_token/refresh_token/expires_in/user; errors carry
// `error_code`. Tokens are HS256-shaped JWTs, so auth-js verifies them via
// GET /auth/v1/user (exactly like a project using a shared JWT secret).
// ─────────────────────────────────────────────────────────────────────────────
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { createServer } from "node:http";

// Run with tsx (see playwright.config.ts) so the catalogue uses the real seed content.
import { GRAMMAR_LESSONS } from "../../src/content/grammar-lessons.ts";
import { LISTENING } from "../../src/content/listening.ts";
import { PRONUNCIATION } from "../../src/content/pronunciation.ts";
import { READING } from "../../src/content/reading.ts";
import { SPEAKING_TOPICS } from "../../src/content/speaking-topics.ts";
import { VOCABULARY } from "../../src/content/vocabulary.ts";
import { WRITING } from "../../src/content/writing.ts";

const SEED_CONTENT = new Map(
  [...SPEAKING_TOPICS, ...GRAMMAR_LESSONS].map((material) => [material.slug, material.content]),
);

const PORT = Number(process.env.MOCK_SUPABASE_PORT ?? 54399);
const SECRET = "e2e-only-secret";

/** @type {Map<string, {id: string, email: string, password: string, metadata: Record<string, unknown>, createdAt: string}>} */
let usersByEmail = new Map();
/** @type {Map<string, string>} refresh token → user id */
let refreshTokens = new Map();
let revokedAccess = new Set();
let resetRequests = [];
/** @type {Map<string, {profile: Record<string, unknown>, preferences: Record<string, unknown>, goals: Record<string, unknown>[]}>} */
let learnerState = new Map();
/** @type {{id: string, created_at: string, action: string, actor_id: string, target_user_id: string | null, target_material_id: string | null}[]} */
let auditLog = [];
/** @type {Map<string, boolean>} material id → published */
let publishedState = new Map();
// OpenAI stand-in (client secrets only). The browser's WebRTC SDP exchange is
// intercepted by Playwright and answered by an in-page loopback peer.
let openaiMode = "ok";
let openaiRequests = [];
/** Gemini stand-in (E2E_AI_PROVIDER=gemini): token mints, structured outputs, TTS. */
let geminiRequests = { tokens: [], generate: [], speech: [] };
const GEMINI_KEY = "gemini-e2e-mock";
/** Requests to the Responses API stand-in (learning feedback). */
let feedbackRequests = [];
/** What the feedback stand-in answers (set per test via /__feedback-output). */
let feedbackOutput = null;
/** What the exam-evaluation stand-in answers (set per test via /__exam-output). */
let examOutput = null;
/** Live-notes stand-in: answer for "turn_analysis" requests, and the requests received. */
let turnOutput = null;
/** Writing-feedback stand-in answer ("writing_feedback" requests). */
let writingOutput = null;
let turnRequests = [];
/** Text-to-speech requests received (the C2 audio document). */
let speechRequests = [];

/** A short SYNTHETIC tone as a WAV file: what the TTS stand-in "reads". */
function toneWav(seconds = 1.2, rate = 8000) {
  const samples = Math.round(seconds * rate);
  const buffer = Buffer.alloc(44 + samples * 2);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + samples * 2, 4);
  buffer.write("WAVEfmt ", 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(rate, 24);
  buffer.writeUInt32LE(rate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++) {
    buffer.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 330 * i) / rate) * 6000), 44 + i * 2);
  }
  return buffer;
}

const isSecretKeyRequest = (req) =>
  `${req.headers.apikey ?? ""} ${req.headers.authorization ?? ""}`.includes("sb_secret_e2e_mock");

/** Applies PostgREST `col=eq.value` and `col=not.is.null` filters. */
function applyFilters(rows, searchParams) {
  return rows.filter((row) =>
    [...searchParams.entries()].every(([column, expression]) => {
      if (["select", "order", "limit", "offset", "on_conflict", "columns"].includes(column)) {
        return true;
      }
      if (!(column in row)) return true;
      if (expression.startsWith("eq.")) return String(row[column]) === expression.slice(3);
      if (expression.startsWith("in.(")) {
        const values = expression
          .slice(4, -1)
          .split(",")
          .map((value) => value.replace(/"/g, ""));
        return values.includes(String(row[column]));
      }
      if (expression === "not.is.null") return row[column] !== null && row[column] !== undefined;
      if (expression === "is.null") return row[column] === null || row[column] === undefined;
      return true;
    }),
  );
}

/** PostgREST `order=col.desc,col2` and `limit=n`, applied after filtering. */
function applyOrderAndLimit(rows, searchParams) {
  let result = [...rows];
  const order = searchParams.get("order");
  if (order) {
    const keys = order.split(",").map((part) => {
      const [column, direction] = part.split(".");
      return { column, descending: direction === "desc" };
    });
    result.sort((a, b) => {
      for (const { column, descending } of keys) {
        const left = a[column];
        const right = b[column];
        if (left === right) continue;
        if (left === null || left === undefined) return 1;
        if (right === null || right === undefined) return -1;
        return (left < right ? -1 : 1) * (descending ? -1 : 1);
      }
      return 0;
    });
  }
  const limit = Number(searchParams.get("limit"));
  return Number.isInteger(limit) && limit > 0 ? result.slice(0, limit) : result;
}

const CATALOGUE = [
  {
    id: "00000000-0000-4000-8000-0000000000a1",
    slug: "a2-mon-week-end",
    kind: "speaking_topic",
    level: "A2",
    title: "Raconter son week-end",
    summary: "Tell what you did last weekend using the passé composé.",
    estimated_minutes: 10,
    content: SEED_CONTENT.get("a2-mon-week-end"),
  },
  {
    id: "00000000-0000-4000-8000-0000000000b1",
    slug: "b1-souvenirs-d-enfance",
    kind: "speaking_topic",
    level: "B1",
    title: "Souvenirs d’enfance",
    summary: "Describe your childhood and tell a memorable story.",
    estimated_minutes: 12,
    content: SEED_CONTENT.get("b1-souvenirs-d-enfance"),
  },
  {
    id: "00000000-0000-4000-8000-0000000000b2",
    slug: "b1-imparfait-ou-passe-compose",
    kind: "grammar_lesson",
    level: "B1",
    title: "Imparfait ou passé composé ?",
    summary: "Separate background description from completed events.",
    estimated_minutes: 15,
    content: SEED_CONTENT.get("b1-imparfait-ou-passe-compose"),
  },
  // Day 19 Learning Center: every self-study material from the real content.
  ...[...LISTENING, ...READING, ...WRITING, ...PRONUNCIATION].map((material, index) => ({
    id: `00000000-0000-4000-8000-${String(900 + index).padStart(12, "0")}`,
    slug: material.slug,
    kind: material.content.type,
    level: material.level,
    title: material.title,
    summary: material.summary,
    estimated_minutes: material.estimatedMinutes,
    content: material.content,
  })),
];

/** The shared vocabulary catalogue (created_by null), with stable ids. */
const VOCABULARY_ITEMS = VOCABULARY.map((item, index) => ({
  id: `00000000-0000-4000-9000-${String(index + 1).padStart(12, "0")}`,
  lemma: item.lemma,
  part_of_speech: item.partOfSpeech,
  gender: item.gender ?? null,
  level: item.level,
  translation_en: item.translationEn,
  example_fr: item.exampleFr,
  example_en: item.exampleEn,
  tags: item.tags ?? [],
  created_by: null,
}));

function defaultPreferences(userId) {
  return {
    user_id: userId,
    teacher_mode: "friendly",
    conversation_style: "balanced",
    support_language: "en",
    speech_speed: 1,
    subtitles_enabled: true,
    store_transcripts: true,
    camera_analysis_enabled: false,
    pause_nudge_seconds: 8,
    pause_help_seconds: 20,
    data_retention_days: null,
  };
}

function stateFor(user) {
  if (!learnerState.has(user.id)) {
    learnerState.set(user.id, {
      profile: {
        id: user.id,
        display_name: user.metadata.display_name ?? null,
        current_level: null,
        target_level: null,
        timezone: user.metadata.timezone ?? "UTC",
        onboarding_completed_at: null,
      },
      preferences: defaultPreferences(user.id),
      goals: [],
      sessions: [],
      conversations: new Map(),
      messages: new Map(),
      reports: [],
      grammarErrors: [],
      examAttempts: [],
      examEvaluations: [],
      vocabularyProgress: [],
      analytics: [],
    });
  }
  return learnerState.get(user.id);
}

function completeOnboarding(user, args) {
  const state = stateFor(user);
  state.profile.current_level = args.p_current_level;
  state.profile.target_level = args.p_target_level;
  state.profile.onboarding_completed_at ??= new Date().toISOString();
  state.preferences.conversation_style = args.p_conversation_style;
  for (const goal of state.goals) goal.is_active = false;
  state.goals.push({
    objective: args.p_objective,
    intensity: args.p_intensity,
    main_difficulty: args.p_main_difficulty,
    target_level: args.p_target_level,
    target_exam_date: args.p_target_exam_date ?? null,
    weekly_minutes_goal: args.p_weekly_minutes_goal,
    is_active: true,
  });
}

function base64url(input) {
  return Buffer.from(input).toString("base64url");
}

function signJwt(payload) {
  const header = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = base64url(JSON.stringify(payload));
  const signature = createHmac("sha256", SECRET).update(`${header}.${body}`).digest("base64url");
  return `${header}.${body}.${signature}`;
}

function verifyJwt(token) {
  const [header, body, signature] = token.split(".");
  if (!header || !body || !signature) return null;
  const expected = createHmac("sha256", SECRET).update(`${header}.${body}`).digest("base64url");
  if (expected !== signature || revokedAccess.has(token)) return null;
  const payload = JSON.parse(Buffer.from(body, "base64url").toString());
  if (payload.exp * 1000 < Date.now()) return null;
  return payload;
}

function userJson(user) {
  return {
    id: user.id,
    aud: "authenticated",
    role: "authenticated",
    email: user.email,
    email_confirmed_at: user.createdAt,
    confirmed_at: user.createdAt,
    created_at: user.createdAt,
    updated_at: user.createdAt,
    app_metadata: { provider: "email", providers: ["email"], ...(user.appMetadata ?? {}) },
    banned_until: user.bannedUntil ?? null,
    user_metadata: user.metadata,
    identities: [{ id: user.id, provider: "email" }],
  };
}

function sessionFor(user) {
  const now = Math.floor(Date.now() / 1000);
  const expiresIn = 3600;
  const accessToken = signJwt({
    sub: user.id,
    email: user.email,
    role: "authenticated",
    aud: "authenticated",
    iat: now,
    exp: now + expiresIn,
    session_id: randomUUID(),
    app_metadata: { provider: "email", ...(user.appMetadata ?? {}) },
  });
  const refreshToken = randomBytes(16).toString("hex");
  refreshTokens.set(refreshToken, user.id);
  return {
    access_token: accessToken,
    token_type: "bearer",
    expires_in: expiresIn,
    expires_at: now + expiresIn,
    refresh_token: refreshToken,
    user: userJson(user),
  };
}

function findUserById(id) {
  for (const user of usersByEmail.values()) if (user.id === id) return user;
  return null;
}

function send(res, status, body, headers = {}) {
  res.writeHead(status, { "content-type": "application/json", ...headers });
  res.end(body === undefined ? "" : JSON.stringify(body));
}

function authError(res, status, code, msg) {
  send(res, status, { code: status, error_code: code, msg });
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString();
  return text ? JSON.parse(text) : {};
}

function bearerUser(req) {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const payload = token ? verifyJwt(token) : null;
  return payload ? { user: findUserById(payload.sub), token } : { user: null, token };
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://127.0.0.1:${PORT}`);
  const route = `${req.method} ${url.pathname}`;

  try {
    // Admin API (secret key): GET/DELETE /auth/v1/admin/users/:id
    const adminUser = url.pathname.match(/^\/auth\/v1\/admin\/users\/([0-9a-f-]{36})$/);
    if (adminUser) {
      const presented = `${req.headers.apikey ?? ""} ${req.headers.authorization ?? ""}`;
      if (!presented.includes("sb_secret_e2e_mock")) {
        return authError(res, 401, "no_authorization", "secret key required");
      }
      const target = findUserById(adminUser[1]);
      if (!target) return authError(res, 404, "user_not_found", "User not found");
      if (req.method === "GET") return send(res, 200, userJson(target));
      if (req.method === "PUT") {
        const body = await readJson(req);
        if (body.ban_duration === "none") target.bannedUntil = null;
        else if (typeof body.ban_duration === "string") {
          target.bannedUntil = new Date(Date.now() + 100 * 365 * 86_400_000).toISOString();
        }
        return send(res, 200, userJson(target));
      }
      if (req.method === "DELETE") {
        usersByEmail.delete(target.email);
        learnerState.delete(target.id);
        return send(res, 200, userJson(target));
      }
    }

    // ── Gemini stand-in: mirrors the REST shapes the official @google/genai SDK reads ──
    if (url.pathname.startsWith("/gemini/")) {
      if (req.headers["x-goog-api-key"] !== GEMINI_KEY) {
        return send(res, 401, {
          error: { code: 401, message: "API key not valid.", status: "UNAUTHENTICATED" },
        });
      }
      if (route === "POST /gemini/v1beta/auth_tokens") {
        const body = await readJson(req);
        geminiRequests.tokens.push(body);
        return send(res, 200, {
          name: `auth_tokens/e2e_${randomBytes(8).toString("hex")}`,
          expireTime: body.expireTime,
          newSessionExpireTime: body.newSessionExpireTime,
          uses: body.uses,
        });
      }
      const generate = url.pathname.match(/^\/gemini\/v1beta\/models\/([^/:]+):generateContent$/);
      if (req.method === "POST" && generate) {
        const body = await readJson(req);
        geminiRequests.generate.push({ model: generate[1], body });
        // The JSON schema tells exam ratings, live notes, writing and reports apart.
        const properties = Object.keys(
          body?.generationConfig?.responseJsonSchema?.properties ?? {},
        );
        const output = properties.includes("criteria")
          ? examOutput
          : properties.includes("issues")
            ? (turnOutput ?? { issues: [] })
            : properties.includes("summary")
              ? feedbackOutput
              : writingOutput;
        if (!output) {
          return send(res, 500, {
            error: { code: 500, message: "no output configured", status: "INTERNAL" },
          });
        }
        return send(res, 200, {
          candidates: [
            {
              content: { role: "model", parts: [{ text: JSON.stringify(output) }] },
              finishReason: "STOP",
            },
          ],
          modelVersion: generate[1],
        });
      }
      if (route === "POST /gemini/v1beta/interactions") {
        const body = await readJson(req);
        geminiRequests.speech.push(body);
        return send(res, 200, {
          id: `int_${randomBytes(6).toString("hex")}`,
          status: "completed",
          model: body.model,
          steps: [
            {
              type: "model_output",
              content: [
                { type: "audio", mime_type: "audio/wav", data: toneWav().toString("base64") },
              ],
            },
          ],
        });
      }
      return send(res, 404, { error: { code: 404, message: "not found", status: "NOT_FOUND" } });
    }

    switch (route) {
      case "GET /health":
        return send(res, 200, { ok: true });

      case "POST /__reset":
        usersByEmail = new Map();
        refreshTokens = new Map();
        revokedAccess = new Set();
        resetRequests = [];
        learnerState = new Map();
        auditLog = [];
        publishedState = new Map();
        openaiMode = "ok";
        openaiRequests = [];
        geminiRequests = { tokens: [], generate: [], speech: [] };
        feedbackRequests = [];
        feedbackOutput = null;
        examOutput = null;
        speechRequests = [];
        turnOutput = null;
        turnRequests = [];
        writingOutput = null;
        return send(res, 200, { ok: true });

      case "POST /__writing-output":
        writingOutput = await readJson(req);
        return send(res, 200, { ok: true });

      case "POST /__turn-output":
        turnOutput = await readJson(req);
        return send(res, 200, { ok: true });

      case "GET /__turn-requests":
        return send(res, 200, turnRequests);

      case "GET /__speech-requests":
        return send(res, 200, speechRequests);

      case "POST /openai/v1/audio/speech": {
        // Mirrors audio.speech.create(): the body is the request, the response is binary audio.
        if (req.headers.authorization !== "Bearer sk-e2e-mock") {
          return send(res, 401, {
            error: { message: "Incorrect API key provided.", code: "invalid_api_key" },
          });
        }
        speechRequests.push(await readJson(req));
        const audio = toneWav();
        res.writeHead(200, { "content-type": "audio/wav", "content-length": audio.length });
        return res.end(audio);
      }

      case "POST /__exam-output":
        examOutput = await readJson(req);
        return send(res, 200, { ok: true });

      case "POST /__feedback-output":
        feedbackOutput = await readJson(req);
        return send(res, 200, { ok: true });

      case "GET /__feedback-requests":
        return send(res, 200, feedbackRequests);

      case "POST /openai/v1/responses": {
        // Mirrors the Responses API shape the SDK's responses.parse() reads.
        if (req.headers.authorization !== "Bearer sk-e2e-mock") {
          return send(res, 401, {
            error: { message: "Incorrect API key provided.", code: "invalid_api_key" },
          });
        }
        const body = await readJson(req);
        // The structured-output format name tells live notes, exam ratings and reports apart.
        const format = body?.text?.format?.name;
        if (format === "turn_analysis") turnRequests.push(body);
        else feedbackRequests.push(body);
        const output =
          format === "turn_analysis"
            ? (turnOutput ?? { issues: [] })
            : format === "writing_feedback"
              ? writingOutput
              : format === "exam_evaluation"
                ? examOutput
                : feedbackOutput;
        if (!output) return send(res, 500, { error: { message: "no feedback configured" } });
        return send(res, 200, {
          id: `resp_${randomBytes(6).toString("hex")}`,
          object: "response",
          created_at: Math.floor(Date.now() / 1000),
          status: "completed",
          model: body.model,
          output: [
            {
              id: `msg_${randomBytes(6).toString("hex")}`,
              type: "message",
              role: "assistant",
              status: "completed",
              content: [{ type: "output_text", text: JSON.stringify(output), annotations: [] }],
            },
          ],
        });
      }

      case "POST /rest/v1/session_reports":
      case "POST /rest/v1/grammar_errors": {
        // AI results: only the server's secret-key client may write them.
        if (!isSecretKeyRequest(req)) {
          return send(res, 403, { code: "42501", message: "permission denied" });
        }
        const rows = [await readJson(req)].flat();
        for (const row of rows) {
          const owner = findUserById(row.user_id);
          if (!owner) return send(res, 409, { code: "23503", message: "fk" });
          const state = stateFor(owner);
          if (route.endsWith("session_reports")) {
            if (state.reports.some((report) => report.session_id === row.session_id)) {
              return send(res, 409, { code: "23505", message: "duplicate key" });
            }
            state.reports.push({ ...row, id: randomUUID(), created_at: new Date().toISOString() });
          } else {
            state.grammarErrors.push({
              ...row,
              id: randomUUID(),
              created_at: new Date().toISOString(),
            });
          }
        }
        res.writeHead(201);
        return res.end();
      }

      case "POST /rest/v1/exam_evaluations": {
        // AI results: only the server's secret-key client may write them.
        if (!isSecretKeyRequest(req)) {
          return send(res, 403, { code: "42501", message: "permission denied" });
        }
        const row = await readJson(req);
        const owner = findUserById(row.user_id);
        if (!owner) return send(res, 409, { code: "23503", message: "fk" });
        const state = stateFor(owner);
        if (!state.examAttempts.some((attempt) => attempt.id === row.attempt_id)) {
          return send(res, 409, { code: "23503", message: "fk" });
        }
        if (state.examEvaluations.some((item) => item.attempt_id === row.attempt_id)) {
          return send(res, 409, { code: "23505", message: "duplicate key" });
        }
        state.examEvaluations.push({
          ...row,
          id: randomUUID(),
          created_at: new Date().toISOString(),
        });
        res.writeHead(201);
        return res.end();
      }

      case "POST /rest/v1/exam_attempts": {
        const { user } = bearerUser(req);
        if (!user) return send(res, 401, { code: "42501", message: "not authenticated" });
        const input = await readJson(req);
        if (input.user_id !== user.id) return send(res, 403, { code: "42501", message: "rls" });
        const now = new Date().toISOString();
        stateFor(user).examAttempts.push({
          id: randomUUID(),
          status: "in_progress",
          current_stage_key: null,
          stage_timings: [],
          started_at: now,
          completed_at: null,
          created_at: now,
          ...input,
        });
        res.writeHead(201);
        return res.end();
      }

      case "POST /rest/v1/vocabulary_progress": {
        // Learner-written under RLS; upsert on (user_id, item_id).
        const { user } = bearerUser(req);
        if (!user) return send(res, 401, { code: "42501", message: "not authenticated" });
        const row = [await readJson(req)].flat()[0];
        if (row.user_id !== user.id) return send(res, 403, { code: "42501", message: "rls" });
        if (!VOCABULARY_ITEMS.some((item) => item.id === row.item_id)) {
          return send(res, 409, { code: "23503", message: "fk" });
        }
        const state = stateFor(user);
        const existing = state.vocabularyProgress.find((item) => item.item_id === row.item_id);
        if (existing) Object.assign(existing, row);
        else
          state.vocabularyProgress.push({
            id: randomUUID(),
            created_at: new Date().toISOString(),
            ...row,
          });
        res.writeHead(201);
        return res.end();
      }

      case "POST /rest/v1/speech_analytics": {
        const { user } = bearerUser(req);
        if (!user) return send(res, 401, { code: "42501", message: "not authenticated" });
        const row = await readJson(req);
        if (row.user_id !== user.id) return send(res, 403, { code: "42501", message: "rls" });
        const state = stateFor(user);
        // Mirrors the RLS policy: camera observations only with the learner's consent.
        if (row.vision_observations != null && !state.preferences.camera_analysis_enabled) {
          return send(res, 403, { code: "42501", message: "rls" });
        }
        state.analytics = state.analytics.filter((item) => item.session_id !== row.session_id);
        state.analytics.push(row);
        res.writeHead(201);
        return res.end();
      }

      case "POST /__openai-mode": {
        openaiMode = (await readJson(req)).mode ?? "ok";
        return send(res, 200, { ok: true });
      }

      case "GET /__openai-requests":
        return send(res, 200, openaiRequests);

      case "GET /__gemini-requests":
        return send(res, 200, geminiRequests);

      case "POST /openai/v1/realtime/client_secrets": {
        // Mirrors the response shape of the official SDK's ClientSecretCreateResponse.
        if (openaiMode === "unauthorized" || req.headers.authorization !== "Bearer sk-e2e-mock") {
          return send(res, 401, {
            error: {
              message: "Incorrect API key provided.",
              type: "invalid_request_error",
              code: "invalid_api_key",
            },
          });
        }
        const body = await readJson(req);
        openaiRequests.push(body);
        return send(res, 200, {
          value: `ek_e2e_${randomBytes(8).toString("hex")}`,
          expires_at: Math.floor(Date.now() / 1000) + (body.expires_after?.seconds ?? 600),
          session: { ...body.session, id: `sess_${randomBytes(6).toString("hex")}` },
        });
      }

      case "POST /rest/v1/rpc/ensure_conversation": {
        const { user } = bearerUser(req);
        if (!user) return send(res, 401, { code: "42501", message: "not authenticated" });
        const { p_session_id: sessionId } = await readJson(req);
        const state = stateFor(user);
        if (!state.sessions.some((row) => row.id === sessionId)) {
          return send(res, 400, { code: "P0002", message: "session not found" });
        }
        if (!state.conversations.has(sessionId)) state.conversations.set(sessionId, randomUUID());
        return send(res, 200, state.conversations.get(sessionId));
      }

      case "POST /rest/v1/conversation_messages": {
        const { user } = bearerUser(req);
        if (!user) return send(res, 401, { code: "42501", message: "not authenticated" });
        const state = stateFor(user);
        if (!state.preferences.store_transcripts) {
          return send(res, 403, {
            code: "42501",
            message: 'new row violates row-level security policy for table "conversation_messages"',
          });
        }
        const rows = await readJson(req);
        for (const row of Array.isArray(rows) ? rows : [rows]) {
          if (row.user_id !== user.id) return send(res, 403, { code: "42501", message: "rls" });
          state.messages.set(`${row.conversation_id}:${row.provider_item_id}`, row);
        }
        res.writeHead(201);
        return res.end();
      }

      case "GET /__reset-requests":
        return send(res, 200, resetRequests);

      case "POST /auth/v1/signup": {
        const body = await readJson(req);
        const email = String(body.email ?? "").toLowerCase();
        if (usersByEmail.has(email)) {
          return authError(res, 422, "user_already_exists", "User already registered");
        }
        if (String(body.password ?? "").length < 8) {
          return authError(res, 422, "weak_password", "Password should be at least 8 characters.");
        }
        const user = {
          id: randomUUID(),
          email,
          password: String(body.password),
          metadata: body.data ?? {},
          createdAt: new Date().toISOString(),
        };
        usersByEmail.set(email, user);
        // Autoconfirm (like a project with email confirmation disabled).
        return send(res, 200, sessionFor(user));
      }

      case "POST /auth/v1/token": {
        const grant = url.searchParams.get("grant_type");
        const body = await readJson(req);
        if (grant === "password") {
          const user = usersByEmail.get(String(body.email ?? "").toLowerCase());
          if (!user || user.password !== body.password) {
            return authError(res, 400, "invalid_credentials", "Invalid login credentials");
          }
          if (user.bannedUntil && Date.parse(user.bannedUntil) > Date.now()) {
            return authError(res, 400, "user_banned", "User is banned");
          }
          user.lastSignInAt = new Date().toISOString();
          return send(res, 200, sessionFor(user));
        }
        if (grant === "refresh_token") {
          const userId = refreshTokens.get(body.refresh_token);
          const user = userId ? findUserById(userId) : null;
          if (!user) return authError(res, 400, "refresh_token_not_found", "Invalid Refresh Token");
          refreshTokens.delete(body.refresh_token);
          return send(res, 200, sessionFor(user));
        }
        return authError(res, 400, "validation_failed", "Unsupported grant type");
      }

      case "GET /auth/v1/user": {
        const { user } = bearerUser(req);
        if (!user) return authError(res, 403, "bad_jwt", "invalid JWT");
        return send(res, 200, userJson(user));
      }

      case "POST /auth/v1/logout": {
        const { token } = bearerUser(req);
        if (token) revokedAccess.add(token);
        res.writeHead(204);
        return res.end();
      }

      case "POST /auth/v1/recover": {
        const body = await readJson(req);
        resetRequests.push({ email: String(body.email ?? "").toLowerCase() });
        return send(res, 200, {});
      }

      // Test helper: mark a learner as onboarded without going through the UI.
      case "POST /__onboard": {
        const body = await readJson(req);
        const user = usersByEmail.get(String(body.email ?? "").toLowerCase());
        if (!user) return send(res, 404, { message: "unknown user" });
        completeOnboarding(user, {
          p_current_level: "B1",
          p_target_level: "B2",
          p_objective: "delf_exam",
          p_intensity: "regular",
          p_main_difficulty: "grammar",
          p_conversation_style: "balanced",
          p_weekly_minutes_goal: 120,
        });
        return send(res, 200, { ok: true });
      }

      case "POST /__seed-progress": {
        // SYNTHETIC finished sessions with their measured analytics and validated reports.
        const body = await readJson(req);
        const user = usersByEmail.get(String(body.email ?? "").toLowerCase());
        if (!user) return send(res, 404, { message: "unknown user" });
        const state = stateFor(user);
        for (const item of body.sessions ?? []) {
          const id = randomUUID();
          const at = new Date(Date.now() - (item.days_ago ?? 0) * 86_400_000).toISOString();
          state.sessions.push({
            id,
            kind: "practice",
            mode: "friendly",
            level: "B1",
            status: "completed",
            material_id: null,
            topic: null,
            focus_rule_key: null,
            started_at: at,
            ended_at: at,
            duration_seconds: 600,
            realtime_model: "gpt-realtime-2.1",
            user_id: user.id,
            created_at: at,
            learning_materials: null,
          });
          state.analytics.push({
            session_id: id,
            user_id: user.id,
            student_speaking_ms: item.student_ms,
            teacher_speaking_ms: item.teacher_ms,
            student_turns: 10,
            words_spoken: 200,
            words_per_minute: item.wpm ?? null,
            long_pause_count: 1,
            longest_pause_ms: 4000,
            avg_response_latency_ms: item.latency_ms ?? null,
            nudges_given: 0,
          });
          if (item.bands) {
            const dimension = (band) => ({ band, comment: "", evidence: [] });
            state.reports.push({
              id: randomUUID(),
              session_id: id,
              user_id: user.id,
              summary: "Synthetic report.",
              strengths: [],
              improvements: [],
              recommended_next: null,
              analysis_model: "gpt-5.5",
              engine_version: "feedback-2026.11.2",
              created_at: at,
              metrics: {
                version: 1,
                dimensions: Object.fromEntries(
                  Object.entries(item.bands).map(([key, band]) => [key, dimension(band)]),
                ),
                pronunciation: "not_assessed",
                corrections: [],
                vocabulary: [],
                evidenceStored: true,
                learnerWords: 200,
              },
            });
          }
        }
        return send(res, 200, { ok: true });
      }

      case "POST /__seed-mistakes": {
        // SYNTHETIC past mistakes, as validated reports would have stored them.
        const body = await readJson(req);
        const user = usersByEmail.get(String(body.email ?? "").toLowerCase());
        if (!user) return send(res, 404, { message: "unknown user" });
        const state = stateFor(user);
        for (const item of body.mistakes ?? []) {
          state.grammarErrors.push({
            id: randomUUID(),
            user_id: user.id,
            session_id: item.session_id ?? randomUUID(),
            category: item.category ?? "grammar",
            rule_key: item.rule_key,
            original_text: item.original_text,
            corrected_text: item.corrected_text,
            explanation: item.explanation ?? "",
            severity: item.severity ?? 2,
            confidence: 0.9,
            created_at: new Date(Date.now() - (item.days_ago ?? 0) * 86_400_000).toISOString(),
          });
        }
        return send(res, 200, { ok: true });
      }

      case "GET /__state": {
        const user = usersByEmail.get(String(url.searchParams.get("email") ?? "").toLowerCase());
        if (!user) return send(res, 200, { exists: false });
        const state = stateFor(user);
        return send(res, 200, {
          exists: true,
          ...state,
          conversations: Object.fromEntries(state.conversations),
          messages: [...state.messages.values()].sort((a, b) => a.sequence - b.sequence),
        });
      }

      case "POST /__make-admin": {
        const body = await readJson(req);
        const user = usersByEmail.get(String(body.email ?? "").toLowerCase());
        if (!user) return send(res, 404, { message: "unknown user" });
        user.appMetadata = { ...(user.appMetadata ?? {}), role: "admin" };
        return send(res, 200, { ok: true });
      }

      case "POST /rest/v1/rpc/is_admin": {
        const { user } = bearerUser(req);
        return send(res, 200, user?.appMetadata?.role === "admin");
      }

      case "POST /rest/v1/rpc/admin_overview":
      case "POST /rest/v1/rpc/admin_list_users":
      case "POST /rest/v1/rpc/admin_get_user":
      case "POST /rest/v1/rpc/admin_list_materials":
      case "POST /rest/v1/rpc/admin_set_material_published":
      case "POST /rest/v1/rpc/admin_list_audit":
      case "POST /rest/v1/rpc/admin_record_action": {
        const { user: actor } = bearerUser(req);
        if (actor?.appMetadata?.role !== "admin") {
          return send(res, 403, { code: "42501", message: "admin only" });
        }
        const args = await readJson(req);
        const fn = url.pathname.split("/").pop();
        const users = [...usersByEmail.values()];
        const isBanned = (u) => Boolean(u.bannedUntil && Date.parse(u.bannedUntil) > Date.now());
        const audit = (action, extra) =>
          auditLog.unshift({
            id: randomUUID(),
            created_at: new Date().toISOString(),
            action,
            actor_id: actor.id,
            target_user_id: null,
            target_material_id: null,
            ...extra,
          });

        if (fn === "admin_overview") {
          const days = [...Array(14).keys()].map((i) => {
            const day = new Date(Date.now() - (13 - i) * 86_400_000).toISOString().slice(0, 10);
            return { day, count: users.filter((u) => u.createdAt.slice(0, 10) === day).length };
          });
          return send(res, 200, {
            total_users: users.length,
            confirmed_users: users.length,
            onboarded_users: users.filter((u) => stateFor(u).profile.onboarding_completed_at)
              .length,
            blocked_users: users.filter(isBanned).length,
            signups_today: days.at(-1).count,
            signups_7d: users.length,
            signups_30d: users.length,
            active_learners_7d: 0,
            sessions_7d: 0,
            completed_sessions_total: 0,
            exam_attempts_7d: 0,
            daily_signups: days,
          });
        }
        if (fn === "admin_list_users") {
          const term = String(args.p_search ?? "").toLowerCase();
          const rows = users
            .filter(
              (u) =>
                !term ||
                u.email.includes(term) ||
                String(u.metadata.display_name ?? "")
                  .toLowerCase()
                  .includes(term),
            )
            .filter((u) =>
              args.p_filter === "blocked"
                ? isBanned(u)
                : args.p_filter === "admins"
                  ? u.appMetadata?.role === "admin"
                  : true,
            )
            .map((u) => {
              const state = stateFor(u);
              return {
                id: u.id,
                email: u.email,
                display_name: state.profile.display_name,
                created_at: u.createdAt,
                last_sign_in_at: u.lastSignInAt ?? null,
                email_confirmed_at: u.createdAt,
                banned_until: u.bannedUntil ?? null,
                is_admin: u.appMetadata?.role === "admin",
                current_level: state.profile.current_level,
                target_level: state.profile.target_level,
                onboarding_completed_at: state.profile.onboarding_completed_at,
                session_count: 0,
                last_session_at: null,
              };
            });
          return send(
            res,
            200,
            rows.map((row) => ({ ...row, total_count: rows.length })),
          );
        }
        if (fn === "admin_get_user") {
          const target = findUserById(args.p_user_id);
          if (!target) return send(res, 400, { code: "P0002", message: "user not found" });
          const state = stateFor(target);
          audit("user_viewed", { target_user_id: target.id });
          return send(res, 200, {
            account: {
              id: target.id,
              email: target.email,
              created_at: target.createdAt,
              last_sign_in_at: target.lastSignInAt ?? null,
              email_confirmed_at: target.createdAt,
              banned_until: target.bannedUntil ?? null,
              is_admin: target.appMetadata?.role === "admin",
              signup_plan: target.metadata.signup_plan ?? null,
            },
            profile: state.profile,
            goal: state.goals.find((g) => g.is_active) ?? null,
            privacy: {
              store_transcripts: state.preferences.store_transcripts,
              camera_analysis_enabled: state.preferences.camera_analysis_enabled,
              data_retention_days: state.preferences.data_retention_days,
            },
            sessions: [],
            session_totals: { total: 0, completed: 0, total_seconds: 0 },
          });
        }
        if (fn === "admin_list_materials") {
          return send(
            res,
            200,
            CATALOGUE.map((m) => ({
              id: m.id,
              slug: m.slug,
              kind: m.kind,
              level: m.level,
              title: m.title,
              is_published: publishedState.get(m.id) ?? true,
              version: 1,
              updated_at: new Date().toISOString(),
            })),
          );
        }
        if (fn === "admin_set_material_published") {
          publishedState.set(args.p_material_id, Boolean(args.p_published));
          audit(args.p_published ? "material_published" : "material_unpublished", {
            target_material_id: args.p_material_id,
          });
          res.writeHead(204);
          return res.end();
        }
        if (fn === "admin_record_action") {
          audit(args.p_action, { target_user_id: args.p_target_user_id ?? null });
          res.writeHead(204);
          return res.end();
        }
        if (fn === "admin_list_audit") {
          return send(
            res,
            200,
            auditLog.slice(0, args.p_limit ?? 50).map((entry) => ({
              id: entry.id,
              created_at: entry.created_at,
              action: entry.action,
              actor_email: findUserById(entry.actor_id)?.email ?? null,
              target_user_id: entry.target_user_id,
              target_email: entry.target_user_id
                ? (findUserById(entry.target_user_id)?.email ?? null)
                : null,
              target_material_title:
                CATALOGUE.find((m) => m.id === entry.target_material_id)?.title ?? null,
              details: {},
            })),
          );
        }
        return send(res, 404, { message: "unknown admin function" });
      }

      case "POST /rest/v1/rpc/complete_onboarding": {
        const { user } = bearerUser(req);
        if (!user) return send(res, 401, { code: "42501", message: "authentication required" });
        completeOnboarding(user, await readJson(req));
        res.writeHead(204);
        return res.end();
      }

      case "POST /rest/v1/rpc/get_dashboard_stats": {
        // Mirrors public.get_dashboard_stats() over the caller's rows (UTC days).
        const { user } = bearerUser(req);
        const state = user ? stateFor(user) : null;
        const done = (state?.sessions ?? []).filter((s) => s.status === "completed");
        const finished = (s) => s.ended_at ?? s.updated_at ?? s.created_at;
        const day = (iso) => iso.slice(0, 10);
        const days = [...new Set(done.map((s) => day(finished(s))))].sort().reverse();
        const today = new Date();
        const yesterday = new Date(Date.now() - 86_400_000);
        let streak = 0;
        if (days[0] === day(today.toISOString()) || days[0] === day(yesterday.toISOString())) {
          let cursor = Date.parse(`${days[0]}T00:00:00Z`);
          for (const d of days) {
            if (Date.parse(`${d}T00:00:00Z`) !== cursor) break;
            streak += 1;
            cursor -= 86_400_000;
          }
        }
        const weekStart = new Date(today);
        weekStart.setUTCHours(0, 0, 0, 0);
        weekStart.setUTCDate(weekStart.getUTCDate() - ((weekStart.getUTCDay() + 6) % 7));
        const ids = new Set(done.map((s) => s.id));
        const speakingMs = (state?.analytics ?? [])
          .filter((a) => ids.has(a.session_id))
          .reduce((sum, a) => sum + (a.student_speaking_ms ?? 0), 0);
        const seconds = (list) => list.reduce((sum, s) => sum + (s.duration_seconds ?? 0), 0);
        return send(res, 200, [
          {
            current_streak_days: streak,
            completed_sessions: done.length,
            completed_lessons: done.filter((s) =>
              ["lesson", "practice", "placement"].includes(s.kind),
            ).length,
            completed_exams: done.filter((s) => s.kind === "exam").length,
            total_session_seconds: seconds(done),
            total_speaking_seconds: Math.floor(speakingMs / 1000),
            last_session_at: done.length ? done.map(finished).sort().at(-1) : null,
            week_session_seconds: seconds(
              done.filter((s) => Date.parse(finished(s)) >= weekStart.getTime()),
            ),
          },
        ]);
      }

      case "POST /rest/v1/rpc/consume_rate_limit": {
        // The E2E stand-in never exhausts budgets (limits are unit- and pgTAP-tested).
        return send(res, 200, [
          {
            allowed: true,
            remaining: 99,
            reset_at: new Date(Date.now() + 3_600_000).toISOString(),
          },
        ]);
      }

      case "POST /rest/v1/learning_sessions": {
        const { user } = bearerUser(req);
        if (!user) return send(res, 401, { code: "42501", message: "not authenticated" });
        const body = await readJson(req);
        const input = Array.isArray(body) ? body[0] : body;
        // Mirrors the database check on focus_rule_key.
        if (
          input.focus_rule_key != null &&
          !/^[a-z0-9_]+(\.[a-z0-9_]+)*$/.test(String(input.focus_rule_key))
        ) {
          return send(res, 400, { code: "23514", message: "check constraint" });
        }
        const row = {
          id: randomUUID(),
          kind: input.kind,
          mode: input.mode,
          level: input.level,
          status: "created",
          material_id: input.material_id ?? null,
          topic: input.topic ?? null,
          focus_rule_key: input.focus_rule_key ?? null,
          started_at: null,
          ended_at: null,
          duration_seconds: null,
          realtime_model: null,
          user_id: user.id,
          created_at: new Date().toISOString(),
          learning_materials: CATALOGUE.find((m) => m.id === input.material_id)
            ? { title: CATALOGUE.find((m) => m.id === input.material_id).title }
            : null,
        };
        stateFor(user).sessions.push(row);
        const wantsObject = (req.headers.accept ?? "").includes("vnd.pgrst.object");
        return send(res, 201, wantsObject ? row : [row]);
      }

      case "POST /rest/v1/rpc/delete_my_learning_data": {
        return send(res, 200, 0);
      }

      default: {
        // Minimal PostgREST emulation for the tables the app reads/writes.
        const match = url.pathname.match(/^\/rest\/v1\/([a-z_]+)$/);
        if (match) {
          const table = match[1];
          const { user } = bearerUser(req);
          const state = user ? stateFor(user) : null;
          if (req.method === "GET") {
            let rows = [];
            if (state && table === "profiles") rows = [state.profile];
            if (state && table === "user_preferences") rows = [state.preferences];
            if (state && table === "learning_goals")
              rows = state.goals.filter((goal) => goal.is_active);
            if (table === "learning_materials")
              rows = applyFilters(
                CATALOGUE.filter((m) => publishedState.get(m.id) ?? true),
                url.searchParams,
              );
            if (table === "vocabulary_items")
              rows = applyFilters(VOCABULARY_ITEMS, url.searchParams);
            if (state && table === "vocabulary_progress")
              rows = applyFilters(state.vocabularyProgress, url.searchParams);
            if (state && table === "learning_sessions") {
              rows = applyFilters(state.sessions, url.searchParams);
            }
            if (state && table === "conversations") {
              rows = applyFilters(
                [...state.conversations.entries()].map(([sessionId, id]) => ({
                  id,
                  session_id: sessionId,
                  user_id: user.id,
                })),
                url.searchParams,
              );
            }
            if (state && table === "conversation_messages") {
              rows = applyFilters([...state.messages.values()], url.searchParams).sort(
                (a, b) => a.sequence - b.sequence,
              );
            }
            if (state && table === "session_reports")
              rows = applyFilters(state.reports, url.searchParams);
            if (state && table === "grammar_errors")
              rows = applyFilters(state.grammarErrors, url.searchParams);
            if (state && table === "speech_analytics")
              rows = applyFilters(state.analytics, url.searchParams);
            if (state && table === "exam_attempts")
              rows = applyFilters(state.examAttempts, url.searchParams);
            if (state && table === "exam_evaluations")
              rows = applyFilters(state.examEvaluations, url.searchParams);
            rows = applyOrderAndLimit(rows, url.searchParams);
            const wantsObject = (req.headers.accept ?? "").includes("vnd.pgrst.object");
            if (wantsObject) {
              return rows.length === 1
                ? send(res, 200, rows[0])
                : send(res, 406, {
                    code: "PGRST116",
                    message: "JSON object requested, multiple (or no) rows returned",
                  });
            }
            return send(res, 200, rows, { "content-range": `0-${rows.length - 1}/${rows.length}` });
          }
          if (req.method === "PATCH" && state) {
            const patch = await readJson(req);
            if (table === "user_preferences") Object.assign(state.preferences, patch);
            if (table === "profiles") Object.assign(state.profile, patch);
            if (table === "exam_attempts") {
              for (const row of applyFilters(state.examAttempts, url.searchParams)) {
                Object.assign(row, patch);
              }
            }
            if (table === "learning_sessions") {
              const matched = applyFilters(state.sessions, url.searchParams);
              for (const row of matched) Object.assign(row, patch);
              if ((req.headers.prefer ?? "").includes("return=representation")) {
                return send(res, 200, matched);
              }
            }
            res.writeHead(204);
            return res.end();
          }
        }
        return send(res, 404, { message: `mock-supabase: no route for ${route}` });
      }
    }
  } catch (error) {
    return send(res, 500, { message: String(error) });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`mock-supabase listening on http://127.0.0.1:${PORT}`);
});
