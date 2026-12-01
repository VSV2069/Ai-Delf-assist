import "server-only";

import { isSupabaseConfigured, publicEnv } from "./public";
import { getServerEnv, type ServerEnv } from "./server";

export type IntegrationState = "configured" | "missing";

export interface IntegrationStatus {
  id: "supabase" | "supabaseAdmin" | "ai" | "avatar";
  label: string;
  state: IntegrationState;
  /** Environment variables that still need a value. Names only, never values. */
  missing: string[];
  /** What the user experiences while the integration is missing. */
  fallback: string;
}

/** Voice teacher, reports and audio: OpenAI or Gemini (src/lib/env/server.ts `resolveAiProvider`). */
function aiStatus(env: ServerEnv): IntegrationStatus {
  const fallback =
    "The AI classroom and exam simulator cannot connect; no simulated teacher is shown.";
  const want = env.AI_PROVIDER;
  if (want === "openai" || (want === "auto" && env.OPENAI_API_KEY)) {
    return {
      id: "ai",
      label: "AI provider: OpenAI (Realtime voice, feedback, audio)",
      state: env.OPENAI_API_KEY ? "configured" : "missing",
      missing: env.OPENAI_API_KEY ? [] : ["OPENAI_API_KEY"],
      fallback,
    };
  }
  if (want === "gemini" || (want === "auto" && env.GEMINI_API_KEY)) {
    return {
      id: "ai",
      label: "AI provider: Google Gemini (Live voice, feedback, audio)",
      state: env.GEMINI_API_KEY ? "configured" : "missing",
      missing: env.GEMINI_API_KEY ? [] : ["GEMINI_API_KEY"],
      fallback,
    };
  }
  return {
    id: "ai",
    label: "AI provider (OpenAI or Google Gemini)",
    state: "missing",
    missing: ["GEMINI_API_KEY or OPENAI_API_KEY"],
    fallback,
  };
}

/**
 * Honest, user-presentable status of every external provider.
 * Used by the setup screen and to label development fallbacks in the UI.
 */
export function getIntegrationStatuses(env: ServerEnv = getServerEnv()): IntegrationStatus[] {
  const supabaseMissing = [
    !publicEnv.NEXT_PUBLIC_SUPABASE_URL && "NEXT_PUBLIC_SUPABASE_URL",
    !publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY && "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  ].filter((value): value is string => Boolean(value));

  const avatarRequired = {
    none: [],
    simli: ["SIMLI_API_KEY", "SIMLI_FACE_ID"],
    // Tavus is not supported yet: the built-in teacher is used whatever its keys.
    tavus: [],
  } as const satisfies Record<ServerEnv["AVATAR_PROVIDER"], readonly (keyof ServerEnv)[]>;
  const avatarMissing = avatarRequired[env.AVATAR_PROVIDER].filter((key) => !env[key]);
  const avatarLabels: Record<ServerEnv["AVATAR_PROVIDER"], string> = {
    none: "Avatar (built-in animated 3D teacher)",
    simli: "Simli realistic avatar",
    tavus: "Tavus avatar (not supported yet)",
  };

  return [
    {
      id: "supabase",
      label: "Supabase (auth & database)",
      state: isSupabaseConfigured() ? "configured" : "missing",
      missing: supabaseMissing,
      fallback: "Sign-in, onboarding and progress tracking are unavailable.",
    },
    {
      id: "supabaseAdmin",
      label: "Supabase admin key",
      state: env.SUPABASE_SECRET_KEY ? "configured" : "missing",
      missing: env.SUPABASE_SECRET_KEY ? [] : ["SUPABASE_SECRET_KEY"],
      fallback: "Saving AI reports and self-service account deletion are unavailable.",
    },
    aiStatus(env),
    {
      id: "avatar",
      label: avatarLabels[env.AVATAR_PROVIDER],
      state: avatarMissing.length === 0 ? "configured" : "missing",
      missing: [...avatarMissing],
      fallback:
        env.AVATAR_PROVIDER === "tavus"
          ? "Tavus isn’t supported yet; the built-in animated 3D teacher is used."
          : "The built-in animated 3D teacher is used (an illustration where WebGL is unavailable), clearly labelled.",
    },
  ];
}
