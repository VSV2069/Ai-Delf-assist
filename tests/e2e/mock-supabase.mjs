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

const CATALOGUE = [
  {
    id: "00000000-0000-4000-8000-0000000000a1",
    slug: "a2-mon-week-end",
    kind: "speaking_topic",
    level: "A2",
    title: "Raconter son week-end",
    summary: "Tell what you did last weekend using the passé composé.",
    estimated_minutes: 10,
    content: { type: "speaking_topic", grammarFocus: ["passe_compose.auxiliary_etre"] },
  },
  {
    id: "00000000-0000-4000-8000-0000000000b1",
    slug: "b1-souvenirs-d-enfance",
    kind: "speaking_topic",
    level: "B1",
    title: "Souvenirs d’enfance",
    summary: "Describe your childhood and tell a memorable story.",
    estimated_minutes: 12,
    content: { type: "speaking_topic", grammarFocus: ["imparfait_vs_passe_compose"] },
  },
  {
    id: "00000000-0000-4000-8000-0000000000b2",
    slug: "b1-imparfait-ou-passe-compose",
    kind: "grammar_lesson",
    level: "B1",
    title: "Imparfait ou passé composé ?",
    summary: "Separate background description from completed events.",
    estimated_minutes: 15,
    content: { type: "grammar_lesson", ruleKey: "imparfait_vs_passe_compose" },
  },
];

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
    app_metadata: { provider: "email", providers: ["email"] },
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
      if (req.method === "DELETE") {
        usersByEmail.delete(target.email);
        learnerState.delete(target.id);
        return send(res, 200, userJson(target));
      }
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
        return send(res, 200, { ok: true });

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

      case "GET /__state": {
        const user = usersByEmail.get(String(url.searchParams.get("email") ?? "").toLowerCase());
        return send(res, 200, user ? { exists: true, ...stateFor(user) } : { exists: false });
      }

      case "POST /rest/v1/rpc/complete_onboarding": {
        const { user } = bearerUser(req);
        if (!user) return send(res, 401, { code: "42501", message: "authentication required" });
        completeOnboarding(user, await readJson(req));
        res.writeHead(204);
        return res.end();
      }

      case "POST /rest/v1/rpc/get_dashboard_stats": {
        return send(res, 200, [
          {
            current_streak_days: 0,
            completed_sessions: 0,
            completed_lessons: 0,
            completed_exams: 0,
            total_session_seconds: 0,
            total_speaking_seconds: 0,
            last_session_at: null,
            week_session_seconds: 0,
          },
        ]);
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
            if (table === "learning_materials") rows = CATALOGUE;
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
