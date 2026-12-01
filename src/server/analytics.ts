import "server-only";

import type { SpeechMetricsInput } from "@/domain/analytics";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { SessionUser } from "./auth/session";

/**
 * Stores the learner's own speech metrics for a session (one row per session,
 * learner-written under RLS). The app has no camera features: nothing visual
 * is ever stored.
 */
export async function saveSpeechAnalytics(
  user: SessionUser,
  sessionId: string,
  metrics: SpeechMetricsInput,
): Promise<void> {
  const supabase = await createSupabaseServerClient();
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
      vision_observations: null,
    },
    { onConflict: "session_id" },
  );
  if (error) throw error;
}
