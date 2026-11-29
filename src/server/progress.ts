import "server-only";

import {
  FEEDBACK_DIMENSIONS,
  reportMetricsSchema,
  type Band,
  type FeedbackDimension,
} from "@/ai/evaluation/learning-feedback";
import {
  progressSummary,
  sessionTrends,
  weeklyCounts,
  weeklySpeakingMinutes,
  type ProgressSummary,
  type SessionPoint,
  type SessionTrendPoint,
  type WeekBucket,
} from "@/domain/progress";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { SessionUser } from "./auth/session";

export interface SkillSnapshot {
  sessionId: string;
  date: string;
  bands: Record<FeedbackDimension, Band>;
}

export interface ProgressData {
  summary: ProgressSummary;
  speakingPerWeek: WeekBucket[];
  mistakesPerWeek: WeekBucket[];
  trends: SessionTrendPoint[];
  /** Most recent reports, oldest first (validated bands only). */
  skills: SkillSnapshot[];
}

const WEEKS = 8;

/** Everything the progress page charts, read under the learner's RLS. */
export async function loadProgress(user: SessionUser, now = Date.now()): Promise<ProgressData> {
  const supabase = await createSupabaseServerClient();
  const since = new Date(now - 120 * 86_400_000).toISOString();
  const [sessions, errors, reports] = await Promise.all([
    supabase
      .from("learning_sessions")
      .select("id, started_at, created_at")
      .eq("user_id", user.id)
      .eq("status", "completed")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("grammar_errors")
      .select("created_at")
      .eq("user_id", user.id)
      .gte("created_at", new Date(now - (WEEKS * 7 + 28) * 86_400_000).toISOString())
      .limit(2000),
    supabase
      .from("session_reports")
      .select("session_id, metrics, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(8),
  ]);
  for (const result of [sessions, errors, reports]) if (result.error) throw result.error;

  const dates = new Map(
    (sessions.data ?? []).map((row) => [row.id, row.started_at ?? row.created_at]),
  );
  let points: SessionPoint[] = [];
  if (dates.size > 0) {
    const analytics = await supabase
      .from("speech_analytics")
      .select(
        "session_id, student_speaking_ms, teacher_speaking_ms, words_per_minute, avg_response_latency_ms, long_pause_count",
      )
      .eq("user_id", user.id)
      .in("session_id", [...dates.keys()]);
    if (analytics.error) throw analytics.error;
    points = (analytics.data ?? [])
      .filter((row) => dates.has(row.session_id))
      .map((row) => ({
        sessionId: row.session_id,
        date: dates.get(row.session_id)!,
        studentSpeakingMs: row.student_speaking_ms,
        teacherSpeakingMs: row.teacher_speaking_ms,
        wordsPerMinute: row.words_per_minute,
        avgResponseLatencyMs: row.avg_response_latency_ms,
        longPauseCount: row.long_pause_count,
      }));
  }

  const mistakeDates = (errors.data ?? []).map((row) => row.created_at);
  const skills: SkillSnapshot[] = (reports.data ?? [])
    .flatMap((row) => {
      const metrics = reportMetricsSchema.safeParse(row.metrics);
      if (!metrics.success) return [];
      const bands = Object.fromEntries(
        FEEDBACK_DIMENSIONS.map((key) => [
          key,
          metrics.data.dimensions[key]?.band ?? "insufficient_evidence",
        ]),
      ) as Record<FeedbackDimension, Band>;
      return [{ sessionId: row.session_id, date: row.created_at, bands }];
    })
    .reverse();

  return {
    summary: progressSummary(points, mistakeDates, now),
    speakingPerWeek: weeklySpeakingMinutes(points, now, WEEKS),
    mistakesPerWeek: weeklyCounts(mistakeDates, now, WEEKS),
    trends: sessionTrends(points, 20),
    skills,
  };
}
