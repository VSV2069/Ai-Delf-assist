import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import type { Tables } from "@/lib/supabase/database.types";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { requireUser, type SessionUser } from "./auth/session";
import { getProfile, type Profile } from "./profiles";

export const ONBOARDING_PATH = "/onboarding";

export interface OnboardedLearner {
  user: SessionUser;
  profile: Profile & {
    current_level: NonNullable<Profile["current_level"]>;
    target_level: NonNullable<Profile["target_level"]>;
  };
}

/**
 * Verified learner who has completed onboarding; otherwise redirects to
 * sign-in or onboarding. Use on every learning page.
 */
export async function requireOnboardedLearner(returnTo: string): Promise<OnboardedLearner> {
  const user = await requireUser(returnTo);
  const profile = await getProfile(user);
  if (!profile?.onboarding_completed_at || !profile.current_level || !profile.target_level) {
    redirect(ONBOARDING_PATH);
  }
  return { user, profile: profile as OnboardedLearner["profile"] };
}

export type ActiveGoal = Pick<
  Tables<"learning_goals">,
  | "objective"
  | "intensity"
  | "main_difficulty"
  | "target_level"
  | "target_exam_date"
  | "weekly_minutes_goal"
>;

export const getActiveGoal = cache(async (user: SessionUser): Promise<ActiveGoal | null> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("learning_goals")
    .select(
      "objective, intensity, main_difficulty, target_level, target_exam_date, weekly_minutes_goal",
    )
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw new Error("Could not load your learning goal.", { cause: error });
  return data;
});

export type Preferences = Omit<Tables<"user_preferences">, "created_at" | "updated_at">;

export const getPreferences = cache(async (user: SessionUser): Promise<Preferences | null> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("user_preferences")
    .select(
      "user_id, teacher_mode, conversation_style, support_language, speech_speed, subtitles_enabled, store_transcripts, camera_analysis_enabled, pause_nudge_seconds, pause_help_seconds, data_retention_days",
    )
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw new Error("Could not load your preferences.", { cause: error });
  return data;
});
