import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { MissingConfigurationError } from "@/lib/env/server";
import { getSupabasePublicConfig } from "@/lib/env/public";

import type { Database } from "./database.types";

/**
 * Per-request Supabase client acting as the signed-in learner (RLS applies).
 * Create a new one for every request; never share it.
 */
export async function createSupabaseServerClient() {
  const config = getSupabasePublicConfig();
  if (!config) {
    throw new MissingConfigurationError("Supabase", [
      "NEXT_PUBLIC_SUPABASE_URL",
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    ]);
  }
  const cookieStore = await cookies();

  return createServerClient<Database>(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // The proxy (src/proxy.ts) refreshes the session cookie instead.
        }
      },
    },
  });
}
