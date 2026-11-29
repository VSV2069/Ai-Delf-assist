import "server-only";

import { isExamCode, type ExamCode } from "@/exams";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { SessionUser } from "./auth/session";

export interface ExamAttemptSummary {
  id: string;
  sessionId: string;
  code: ExamCode;
  status: "in_progress" | "completed" | "abandoned";
  startedAt: string;
  completedAt: string | null;
  /** Null until evaluated, or when the exam is scored by performance levels only. */
  totalScore: number | null;
  maxScore: number | null;
}

/** The learner's simulation history, newest first (RLS-scoped). */
export async function listExamAttempts(
  user: SessionUser,
  limit = 20,
): Promise<ExamAttemptSummary[]> {
  const supabase = await createSupabaseServerClient();
  const attempts = await supabase
    .from("exam_attempts")
    .select("id, session_id, exam_code, status, started_at, completed_at")
    .eq("user_id", user.id)
    .order("started_at", { ascending: false })
    .limit(limit);
  if (attempts.error) throw attempts.error;
  const rows = (attempts.data ?? []).filter((row) => isExamCode(row.exam_code));
  if (rows.length === 0) return [];

  const evaluations = await supabase
    .from("exam_evaluations")
    .select("attempt_id, total_score, max_score")
    .in(
      "attempt_id",
      rows.map((row) => row.id),
    );
  if (evaluations.error) throw evaluations.error;
  const byAttempt = new Map((evaluations.data ?? []).map((row) => [row.attempt_id, row]));

  return rows.map((row) => {
    const evaluation = byAttempt.get(row.id);
    return {
      id: row.id,
      sessionId: row.session_id,
      code: row.exam_code as ExamCode,
      status: row.status,
      startedAt: row.started_at,
      completedAt: row.completed_at,
      totalScore: evaluation?.total_score ?? null,
      maxScore: evaluation?.max_score ?? null,
    };
  });
}
