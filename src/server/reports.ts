import "server-only";

import { z } from "zod";

import { reportMetricsSchema, type ReportMetrics } from "@/ai/evaluation/learning-feedback";
import type { SpeechMetricsInput } from "@/domain/analytics";
import { visionSummarySchema } from "@/domain/vision";
import type { SessionDto } from "@/domain/sessions";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { SessionUser } from "./auth/session";
import { loadExamReport, type ExamReportData } from "./exam-reports";
import { ApiError } from "./http";
import { getOwnSession, toSessionDto } from "./sessions";

export interface ReportView {
  summary: string;
  strengths: string[];
  improvements: string[];
  recommendedNext: { ruleKey: string | null; reason: string } | null;
  metrics: ReportMetrics;
  analysisModel: string;
  createdAt: string;
}

export interface SessionReportData {
  session: SessionDto;
  title: string;
  report: ReportView | null;
  /** True when a stored report exists but cannot be read (unknown version). */
  reportUnreadable: boolean;
  analytics: SpeechMetricsInput | null;
}

const recommendedNextSchema = z
  .object({ ruleKey: z.string().nullable(), reason: z.string() })
  .nullable();

const KIND_LABELS: Record<SessionDto["kind"], string> = {
  lesson: "Lesson",
  practice: "Speaking practice",
  placement: "Placement conversation",
  exam: "Exam simulation",
};

/** Everything the report page shows, read under the learner's RLS. */
export async function loadSessionReport(
  user: SessionUser,
  sessionId: string,
): Promise<SessionReportData | null> {
  if (!z.uuid().safeParse(sessionId).success) return null;
  let session: SessionDto;
  try {
    session = toSessionDto(await getOwnSession(user, sessionId));
  } catch (error) {
    if (error instanceof ApiError && error.code === "NOT_FOUND") return null;
    throw error;
  }

  const supabase = await createSupabaseServerClient();
  const [reportResult, analyticsResult, materialResult] = await Promise.all([
    supabase
      .from("session_reports")
      .select(
        "summary, strengths, improvements, recommended_next, metrics, analysis_model, created_at",
      )
      .eq("session_id", sessionId)
      .maybeSingle(),
    supabase
      .from("speech_analytics")
      .select(
        "student_speaking_ms, teacher_speaking_ms, student_turns, words_spoken, words_per_minute, long_pause_count, longest_pause_ms, avg_response_latency_ms, nudges_given, vision_observations",
      )
      .eq("session_id", sessionId)
      .maybeSingle(),
    session.materialId
      ? supabase
          .from("learning_materials")
          .select("title")
          .eq("id", session.materialId)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  for (const result of [reportResult, analyticsResult, materialResult]) {
    if (result.error) throw result.error;
  }

  let report: ReportView | null = null;
  let reportUnreadable = false;
  const row = reportResult.data;
  if (row) {
    const metrics = reportMetricsSchema.safeParse(row.metrics);
    const next = recommendedNextSchema.safeParse(row.recommended_next ?? null);
    if (metrics.success) {
      report = {
        summary: row.summary,
        strengths: row.strengths,
        improvements: row.improvements,
        recommendedNext: next.success ? next.data : null,
        metrics: metrics.data,
        analysisModel: row.analysis_model,
        createdAt: row.created_at,
      };
    } else {
      reportUnreadable = true;
    }
  }

  const analyticsRow = analyticsResult.data;
  return {
    session,
    title: materialResult.data?.title ?? session.topic ?? KIND_LABELS[session.kind],
    report,
    reportUnreadable,
    analytics: analyticsRow
      ? {
          studentSpeakingMs: analyticsRow.student_speaking_ms,
          teacherSpeakingMs: analyticsRow.teacher_speaking_ms,
          studentTurns: analyticsRow.student_turns,
          wordsSpoken: analyticsRow.words_spoken,
          wordsPerMinute: analyticsRow.words_per_minute,
          longPauseCount: analyticsRow.long_pause_count,
          longestPauseMs: analyticsRow.longest_pause_ms,
          avgResponseLatencyMs: analyticsRow.avg_response_latency_ms,
          nudgesGiven: analyticsRow.nudges_given,
          visionObservations:
            visionSummarySchema.safeParse(analyticsRow.vision_observations).data ?? null,
        }
      : null,
  };
}

export type AnyReportData =
  { kind: "lesson"; data: SessionReportData } | { kind: "exam"; data: ExamReportData };

/** Report page data: exam simulations get their rubric report, other sessions the lesson report. */
export async function loadReport(
  user: SessionUser,
  sessionId: string,
): Promise<AnyReportData | null> {
  if (!z.uuid().safeParse(sessionId).success) return null;
  let session: SessionDto;
  try {
    session = toSessionDto(await getOwnSession(user, sessionId));
  } catch (error) {
    if (error instanceof ApiError && error.code === "NOT_FOUND") return null;
    throw error;
  }
  if (session.kind === "exam") {
    const data = await loadExamReport(user, session);
    return data ? { kind: "exam", data } : null;
  }
  const data = await loadSessionReport(user, sessionId);
  return data ? { kind: "lesson", data } : null;
}
