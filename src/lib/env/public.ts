import { z } from "zod";

/**
 * Public (browser-safe) environment variables.
 *
 * Next.js only inlines `NEXT_PUBLIC_*` variables when they are referenced
 * literally (`process.env.NEXT_PUBLIC_X`), so every key is listed explicitly.
 * Never add a secret here: everything in this object ships to the browser.
 */
const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: z.url().optional(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1).optional(),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

function emptyToUndefined(value: string | undefined): string | undefined {
  return value === undefined || value.trim() === "" ? undefined : value.trim();
}

export function readPublicEnv(): PublicEnv {
  return publicEnvSchema.parse({
    NEXT_PUBLIC_SITE_URL: emptyToUndefined(process.env.NEXT_PUBLIC_SITE_URL),
    NEXT_PUBLIC_SUPABASE_URL: emptyToUndefined(process.env.NEXT_PUBLIC_SUPABASE_URL),
    // Supabase's newer "publishable" key replaces the legacy anon key; accept both.
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      emptyToUndefined(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) ??
      emptyToUndefined(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  });
}

export const publicEnv: PublicEnv = readPublicEnv();

/**
 * Local demo (`npm run demo`): the app runs against the in-memory test
 * stand-in with a seeded sample account. Only changes labelling — every page
 * then says the data is simulated. Never set it on a deployment.
 */
export const isDemoMode: boolean = process.env.NEXT_PUBLIC_DEMO_MODE === "1";

export function isSupabaseConfigured(env: PublicEnv = publicEnv): boolean {
  return Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}

export interface SupabasePublicConfig {
  url: string;
  publishableKey: string;
}

/** Returns the Supabase URL + publishable key, or null when not configured. */
export function getSupabasePublicConfig(env: PublicEnv = publicEnv): SupabasePublicConfig | null {
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return null;
  return {
    url: env.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  };
}

export const SUPABASE_NOT_CONFIGURED_MESSAGE =
  "Accounts are not available yet: this deployment has no Supabase project configured " +
  "(NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY).";
