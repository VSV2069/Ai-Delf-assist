"use client";

import { createBrowserClient } from "@supabase/ssr";

import { getSupabasePublicConfig } from "@/lib/env/public";

import type { Database } from "./database.types";

/** Browser Supabase client (publishable key + the learner's session cookie). */
export function createSupabaseBrowserClient() {
  const config = getSupabasePublicConfig();
  if (!config) {
    throw new Error("Supabase is not configured.");
  }
  return createBrowserClient<Database>(config.url, config.publishableKey);
}
