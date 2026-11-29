import "server-only";

import {
  grammarFocusActivity,
  freePracticeActivity,
  rulePracticeActivity,
  placementActivity,
  topicActivity,
} from "@/ai/conversation/activities";
import type { ActivityBrief, ConversationContext } from "@/ai/conversation/types";
import { isLanguageRuleKey, LANGUAGE_RULES } from "@/domain/language-rules";
import { materialContentSchema } from "@/domain/materials";
import { aggregateWeaknesses } from "@/domain/recommendations";
import type { SessionDto } from "@/domain/sessions";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { SessionUser } from "./auth/session";
import { ApiError } from "./http";
import { getActiveGoal, getPreferences } from "./learner";
import { getProfile } from "./profiles";

const PLANNED_MINUTES: Record<SessionDto["kind"], number> = {
  lesson: 12,
  practice: 10,
  placement: 8,
  exam: 20,
};

/**
 * Assembles the conversation context for a session from the database (all
 * reads under the learner's RLS). Used to compose realtime instructions.
 */
export async function buildConversationContext(
  user: SessionUser,
  session: SessionDto,
): Promise<ConversationContext> {
  const supabase = await createSupabaseServerClient();
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();

  const [profile, goal, preferences, errorsResult, reportResult, materialResult] =
    await Promise.all([
      getProfile(user),
      getActiveGoal(user),
      getPreferences(user),
      supabase
        .from("grammar_errors")
        .select("rule_key")
        .eq("user_id", user.id)
        .gte("created_at", since)
        .limit(500),
      supabase
        .from("session_reports")
        .select("summary")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      session.materialId
        ? supabase
            .from("learning_materials")
            .select("title, content")
            .eq("id", session.materialId)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null }),
    ]);
  for (const result of [errorsResult, reportResult, materialResult]) {
    if (result.error) throw result.error;
  }
  if (!profile?.current_level || !profile.target_level) {
    throw new ApiError("ONBOARDING_REQUIRED", "Finish setting up your learning profile first.");
  }

  let activity: ActivityBrief;
  if (session.kind === "placement") {
    activity = placementActivity();
  } else if (materialResult.data) {
    const content = materialContentSchema.safeParse(materialResult.data.content);
    if (!content.success) throw new ApiError("NOT_FOUND", "This lesson is not available.");
    if (content.data.type === "speaking_topic") {
      activity = topicActivity(materialResult.data.title, content.data);
    } else if (content.data.type === "grammar_lesson") {
      activity = grammarFocusActivity(materialResult.data.title, content.data);
    } else {
      // Listening, reading, writing and pronunciation are self-study, not classroom lessons.
      throw new ApiError("NOT_FOUND", "This lesson is not available.");
    }
  } else if (session.materialId) {
    throw new ApiError("NOT_FOUND", "This lesson is not available.");
  } else if (session.focusRuleKey && isLanguageRuleKey(session.focusRuleKey)) {
    activity = rulePracticeActivity(session.focusRuleKey);
  } else {
    activity = freePracticeActivity(session.topic);
  }

  const recurringIssues = aggregateWeaknesses(
    (errorsResult.data ?? []).map((row) => row.rule_key),
  ).map((weakness) => ({
    label: isLanguageRuleKey(weakness.ruleKey)
      ? LANGUAGE_RULES[weakness.ruleKey].label
      : weakness.ruleKey,
    count: weakness.count,
  }));

  return {
    learner: {
      displayName: profile.display_name,
      level: session.level as typeof profile.current_level,
      targetLevel: profile.target_level,
      objective: goal?.objective ?? null,
      mainDifficulty: goal?.main_difficulty ?? null,
      supportLanguage: preferences?.support_language === "fr" ? "fr" : "en",
    },
    mode: session.mode,
    style: preferences?.conversation_style ?? "balanced",
    activity,
    memory: { recurringIssues, lastSessionSummary: reportResult.data?.summary ?? null },
    timing: { plannedMinutes: PLANNED_MINUTES[session.kind] },
    speechSpeed: Number(preferences?.speech_speed ?? 1),
    pauses: {
      nudgeSeconds: preferences?.pause_nudge_seconds ?? 8,
      helpSeconds: preferences?.pause_help_seconds ?? 20,
    },
  };
}
