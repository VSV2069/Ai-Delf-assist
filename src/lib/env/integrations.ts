import "server-only";

import { isSupabaseConfigured, publicEnv } from "./public";
import { getServerEnv, type ServerEnv } from "./server";

export type IntegrationState = "configured" | "missing";

export interface IntegrationStatus {
  id: "supabase" | "supabaseAdmin" | "openai" | "avatar";
  label: string;
  state: IntegrationState;
  /** Environment variables that still need a value. Names only, never values. */
  missing: string[];
  /** What the user experiences while the integration is missing. */
  fallback: string;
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
    {
      id: "openai",
      label: "OpenAI Realtime (AI teacher voice)",
      state: env.OPENAI_API_KEY ? "configured" : "missing",
      missing: env.OPENAI_API_KEY ? [] : ["OPENAI_API_KEY"],
      fallback: "The AI classroom cannot connect; no simulated teacher is shown.",
    },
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
