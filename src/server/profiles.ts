import "server-only";

import { cache } from "react";

import type { Tables } from "@/lib/supabase/database.types";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { SessionUser } from "./auth/session";

export type Profile = Pick<
  Tables<"profiles">,
  "id" | "display_name" | "current_level" | "target_level" | "timezone" | "onboarding_completed_at"
>;

/** The learner's own profile (RLS restricts the query to their row). */
export const getProfile = cache(async (user: SessionUser): Promise<Profile | null> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, display_name, current_level, target_level, timezone, onboarding_completed_at")
    .eq("id", user.id)
    .maybeSingle();
  if (error) throw new Error("Could not load your profile.", { cause: error });
  return data;
});
