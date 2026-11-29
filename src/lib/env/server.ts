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

export function requireSupabaseAdmin(env: ServerEnv = getServerEnv()) {
  if (!env.SUPABASE_SECRET_KEY) {
    throw new MissingConfigurationError("Supabase admin", ["SUPABASE_SECRET_KEY"]);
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
