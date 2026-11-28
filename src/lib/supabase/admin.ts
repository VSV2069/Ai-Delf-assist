import "server-only";

import { createClient } from "@supabase/supabase-js";

import { MissingConfigurationError, requireSupabaseAdmin } from "@/lib/env/server";
import { getSupabasePublicConfig } from "@/lib/env/public";

import type { Database } from "./database.types";

/**
 * Secret-key client. BYPASSES ROW LEVEL SECURITY.
 * Only for: writing AI-generated results (reports, detected mistakes, exam
 * scores) for an already-verified user, and deleting accounts. Always pass
 * the verified user id explicitly; never accept it from client input.
 */
export function createSupabaseAdminClient() {
  const config = getSupabasePublicConfig();
  if (!config) {
    throw new MissingConfigurationError("Supabase", ["NEXT_PUBLIC_SUPABASE_URL"]);
  }
  const { secretKey } = requireSupabaseAdmin();
  return createClient<Database>(config.url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
