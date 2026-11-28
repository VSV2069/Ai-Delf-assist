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
    tavus: ["TAVUS_API_KEY", "TAVUS_REPLICA_ID"],
  } as const satisfies Record<ServerEnv["AVATAR_PROVIDER"], readonly (keyof ServerEnv)[]>;
  const avatarMissing = avatarRequired[env.AVATAR_PROVIDER].filter((key) => !env[key]);
  const avatarLabels: Record<ServerEnv["AVATAR_PROVIDER"], string> = {
    none: "Avatar (built-in fallback)",
    simli: "Simli realistic avatar",
    tavus: "Tavus realistic avatar",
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
      fallback: "A clearly labelled illustrated fallback teacher is used.",
    },
  ];
}
