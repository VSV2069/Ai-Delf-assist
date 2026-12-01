import "server-only";

import { z } from "zod";

/**
 * Server-only environment variables. Importing this module from a Client
 * Component fails the build (`server-only`), which keeps provider secrets
 * out of the browser bundle.
 *
 * Every provider is optional at boot so the app can run (and clearly label
 * what is missing) before all credentials exist. Code that needs a provider
 * must call the matching `require*` helper, which throws a typed
 * `MissingConfigurationError` instead of silently falling back.
 */
const optionalString = z
  .string()
  .optional()
  .transform((value) => (value === undefined || value.trim() === "" ? undefined : value.trim()));

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  // Supabase server-side secret key. Bypasses RLS: used only to write
  // AI-generated results and to delete accounts. Never import into client code.
  SUPABASE_SECRET_KEY: optionalString,

  // OpenAI
  OPENAI_API_KEY: optionalString,
  OPENAI_REALTIME_MODEL: optionalString,
  OPENAI_REALTIME_VOICE: optionalString,
  OPENAI_TRANSCRIPTION_MODEL: optionalString,
  OPENAI_ANALYSIS_MODEL: optionalString,
  OPENAI_TTS_MODEL: optionalString,
  OPENAI_LIVE_ANALYSIS_MODEL: optionalString,
  // Testing / proxies only: points the server SDK at another OpenAI-compatible
  // base URL (the E2E suite uses a local stand-in). Unset in production.
  OPENAI_BASE_URL: optionalString.pipe(z.url().optional()),

  // Google Gemini (alternative AI provider; one key runs voice, reports and audio)
  GEMINI_API_KEY: optionalString,
  GEMINI_LIVE_MODEL: optionalString,
  GEMINI_LIVE_VOICE: optionalString,
  GEMINI_TEXT_MODEL: optionalString,
  // Used for reports only when the text model stays overloaded after retries.
  GEMINI_TEXT_FALLBACK_MODEL: optionalString,
  GEMINI_TTS_MODEL: optionalString,
  GEMINI_TTS_VOICE: optionalString,
  // "paid" only when the key's Cloud project has active billing (Gemini API "Paid
  // Services"). Anything else is treated as the free tier, whose data Google may
  // use to improve its products — learners are told so before they speak.
  GEMINI_BILLING: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.enum(["free", "paid"]).default("free"),
  ),
  // Testing only: points the server SDK at a local stand-in (E2E). Unset in production.
  GEMINI_BASE_URL: optionalString.pipe(z.url().optional()),

  // Which provider runs the AI features: "auto" prefers OpenAI when its key is
  // set, then Gemini. Never falls back silently when the chosen one fails.
  AI_PROVIDER: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.enum(["auto", "openai", "gemini"]).default("auto"),
  ),

  // Avatar provider ("none" uses the clearly-labelled built-in fallback teacher)
  AVATAR_PROVIDER: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.enum(["none", "simli", "tavus"]).default("none"),
  ),
  SIMLI_API_KEY: optionalString,
  SIMLI_FACE_ID: optionalString,
  // Testing / proxies only. Defaults to the SDK's https://api.simli.ai.
  SIMLI_BASE_URL: optionalString.pipe(z.url().optional()),
  TAVUS_API_KEY: optionalString,
  TAVUS_REPLICA_ID: optionalString,
  TAVUS_PERSONA_ID: optionalString,

  // Internal tools
  ENABLE_INTERNAL_TOOLS: optionalString,
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | undefined;

export function getServerEnv(): ServerEnv {
  if (!cached) {
    cached = serverEnvSchema.parse(process.env);
  }
  return cached;
}

/** For tests only: re-read `process.env` on the next access. */
export function resetServerEnvCache(): void {
  cached = undefined;
}

export class MissingConfigurationError extends Error {
  readonly missing: readonly string[];

  constructor(feature: string, missing: readonly string[]) {
    super(`${feature} is not configured. Missing: ${missing.join(", ")}`);
    this.name = "MissingConfigurationError";
    this.missing = missing;
  }
}

/**
 * Realtime defaults, verified against the official `openai@7.65.0` SDK types
 * (see docs/AI_SYSTEM.md §1). `gpt-realtime` and `gpt-4o-transcribe` are
 * deprecated and must not be used.
 */
export const REALTIME_DEFAULTS = {
  model: "gpt-realtime-2.1",
  voice: "marin",
  transcriptionModel: "gpt-transcribe",
} as const;

/** Text model for learning feedback (structured outputs). Overridable. */
export const ANALYSIS_DEFAULT_MODEL = "gpt-5.5";

/**
 * Text-to-speech for the C2 audio document (`audio.speech.create`, verified in
 * the SDK's `SpeechModel` type). A different voice from the examiner's, so the
 * recording and the examiner are not confused.
 */
export const TTS_DEFAULTS = { model: "gpt-4o-mini-tts", voice: "cedar" } as const;

export function requireOpenAI(env: ServerEnv = getServerEnv()) {
  if (!env.OPENAI_API_KEY) {
    throw new MissingConfigurationError("OpenAI", ["OPENAI_API_KEY"]);
  }
  return {
    apiKey: env.OPENAI_API_KEY,
    realtimeModel: env.OPENAI_REALTIME_MODEL ?? REALTIME_DEFAULTS.model,
    voice: env.OPENAI_REALTIME_VOICE ?? REALTIME_DEFAULTS.voice,
    transcriptionModel: env.OPENAI_TRANSCRIPTION_MODEL ?? REALTIME_DEFAULTS.transcriptionModel,
    analysisModel: env.OPENAI_ANALYSIS_MODEL ?? ANALYSIS_DEFAULT_MODEL,
    ttsModel: env.OPENAI_TTS_MODEL ?? TTS_DEFAULTS.model,
    /** Live notes after each turn; defaults to the analysis model. */
    liveAnalysisModel:
      env.OPENAI_LIVE_ANALYSIS_MODEL ?? env.OPENAI_ANALYSIS_MODEL ?? ANALYSIS_DEFAULT_MODEL,
    baseURL: env.OPENAI_BASE_URL,
  };
}

/**
 * Gemini defaults, verified against the official docs (Live API, models,
 * speech generation; read 2026-12-01) and the `@google/genai@3.6.1` SDK
 * types. See docs/AI_SYSTEM.md §12.
 */
export const GEMINI_DEFAULTS = {
  liveModel: "gemini-3.8-live",
  liveVoice: "Erinome",
  textModel: "gemini-3.8-flash",
  /** Stable, structured outputs supported (model page, read 2026-12-01). */
  textFallbackModel: "gemini-3.5-flash-lite",
  ttsModel: "gemini-3.8-flash-tts",
  /** A different voice from the examiner's, so the recording is not confused with it. */
  ttsVoice: "Charon",
} as const;

export function requireGemini(env: ServerEnv = getServerEnv()) {
  if (!env.GEMINI_API_KEY) {
    throw new MissingConfigurationError("Gemini", ["GEMINI_API_KEY"]);
  }
  return {
    apiKey: env.GEMINI_API_KEY,
    liveModel: env.GEMINI_LIVE_MODEL ?? GEMINI_DEFAULTS.liveModel,
    liveVoice: env.GEMINI_LIVE_VOICE ?? GEMINI_DEFAULTS.liveVoice,
    textModel: env.GEMINI_TEXT_MODEL ?? GEMINI_DEFAULTS.textModel,
    textFallbackModel: env.GEMINI_TEXT_FALLBACK_MODEL ?? GEMINI_DEFAULTS.textFallbackModel,
    ttsModel: env.GEMINI_TTS_MODEL ?? GEMINI_DEFAULTS.ttsModel,
    ttsVoice: env.GEMINI_TTS_VOICE ?? GEMINI_DEFAULTS.ttsVoice,
    baseUrl: env.GEMINI_BASE_URL,
  };
}

export type AiProvider =
  | { name: "openai"; openai: ReturnType<typeof requireOpenAI> }
  | { name: "gemini"; gemini: ReturnType<typeof requireGemini> };

/**
 * The provider that runs the AI features (voice, reports, audio, writing
 * feedback). `AI_PROVIDER=openai|gemini` forces one (and fails if its key is
 * missing); `auto` uses OpenAI when its key is set, otherwise Gemini.
 */
export function resolveAiProvider(env: ServerEnv = getServerEnv()): AiProvider {
  if (env.AI_PROVIDER === "openai") return { name: "openai", openai: requireOpenAI(env) };
  if (env.AI_PROVIDER === "gemini") return { name: "gemini", gemini: requireGemini(env) };
  if (env.OPENAI_API_KEY) return { name: "openai", openai: requireOpenAI(env) };
  if (env.GEMINI_API_KEY) return { name: "gemini", gemini: requireGemini(env) };
  throw new MissingConfigurationError("AI provider", ["GEMINI_API_KEY or OPENAI_API_KEY"]);
}

/** Env var names an administrator must set before the AI features can run (empty = ready). */
export function missingAiConfiguration(env: ServerEnv = getServerEnv()): readonly string[] {
  try {
    resolveAiProvider(env);
    return [];
  } catch (error) {
    if (error instanceof MissingConfigurationError) return error.missing;
    throw error;
  }
}

/** True when an AI provider (OpenAI or Gemini) is configured for the classroom and exams. */
export function isAiConfigured(env: ServerEnv = getServerEnv()): boolean {
  return missingAiConfiguration(env).length === 0;
}

/**
 * True for a key that can't write AI results: the publishable key or a legacy
 * `anon` JWT pasted into SUPABASE_SECRET_KEY (writes then fail with 42501).
 */
export function isNotASecretKey(key: string): boolean {
  if (key.startsWith("sb_publishable_")) return true;
  const payload = key.split(".")[1];
  if (!key.startsWith("eyJ") || !payload) return false;
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      role?: unknown;
    };
    return claims.role === "anon";
  } catch {
    return false;
  }
}

export function requireSupabaseAdmin(env: ServerEnv = getServerEnv()) {
  if (!env.SUPABASE_SECRET_KEY) {
    throw new MissingConfigurationError("Supabase admin", ["SUPABASE_SECRET_KEY"]);
  }
  if (isNotASecretKey(env.SUPABASE_SECRET_KEY)) {
    console.error("[config] SUPABASE_SECRET_KEY holds a publishable/anon key");
    throw new MissingConfigurationError("Supabase admin", [
      "SUPABASE_SECRET_KEY (the secret key sb_secret_…, not the publishable key)",
    ]);
  }
  return { secretKey: env.SUPABASE_SECRET_KEY };
}

export function requireSimli(env: ServerEnv = getServerEnv()) {
  const missing = (["SIMLI_API_KEY", "SIMLI_FACE_ID"] as const).filter((key) => !env[key]);
  if (missing.length > 0) {
    throw new MissingConfigurationError("Simli avatar", missing);
  }
  return {
    apiKey: env.SIMLI_API_KEY as string,
    faceId: env.SIMLI_FACE_ID as string,
    baseURL: env.SIMLI_BASE_URL ?? "https://api.simli.ai",
  };
}

export function requireTavus(env: ServerEnv = getServerEnv()) {
  const missing = (["TAVUS_API_KEY", "TAVUS_REPLICA_ID"] as const).filter((key) => !env[key]);
  if (missing.length > 0) {
    throw new MissingConfigurationError("Tavus avatar", missing);
  }
  return {
    apiKey: env.TAVUS_API_KEY as string,
    replicaId: env.TAVUS_REPLICA_ID as string,
    personaId: env.TAVUS_PERSONA_ID,
  };
}
