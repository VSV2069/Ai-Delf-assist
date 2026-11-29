import "server-only";

import type { SpeechMetricsInput } from "@/domain/analytics";
import type { Json } from "@/lib/supabase/database.types";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { SessionUser } from "./auth/session";
import { getPreferences } from "./learner";

/**
 * Stores the learner's own speech metrics for a session (one row per session,
 * learner-written under RLS). Camera observations are kept only for lessons
 * (`allowVision`, never exams) and only while the learner has opted in —
 * checked here and again by the RLS policy.
 */
export async function saveSpeechAnalytics(
  user: SessionUser,
  sessionId: string,
  metrics: SpeechMetricsInput,
  options: { allowVision?: boolean } = {},
): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const vision =
    options.allowVision && metrics.visionObservations
      ? (await getPreferences(user))?.camera_analysis_enabled
        ? metrics.visionObservations
        : null
      : null;
  const { error } = await supabase.from("speech_analytics").upsert(
    {
      session_id: sessionId,
      user_id: user.id,
      student_speaking_ms: metrics.studentSpeakingMs,
      teacher_speaking_ms: metrics.teacherSpeakingMs,
      student_turns: metrics.studentTurns,
      words_spoken: metrics.wordsSpoken,
      words_per_minute: metrics.wordsPerMinute,
      long_pause_count: metrics.longPauseCount,
      longest_pause_ms: metrics.longestPauseMs,
      avg_response_latency_ms: metrics.avgResponseLatencyMs,
      nudges_given: metrics.nudgesGiven,
      vision_observations: vision as unknown as Json,
    },
    { onConflict: "session_id" },
  );
  if (error) throw error;
}
