import "server-only";

import { storedCriteriaSchema, type StoredCriterion } from "@/ai/exam/evaluation";
import type { StageTiming } from "@/ai/exam/exam-machine";
import type { SessionDto } from "@/domain/sessions";
import { getScenarios, isExamCode, type ExamCode } from "@/exams";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { SessionUser } from "./auth/session";
import { stageTimingsSchema } from "./exam-sessions";

export interface ExamEvaluationView {
  criteria: StoredCriterion[];
  totalScore: number | null;
  maxScore: number;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  analysisModel: string;
  rubricVersion: string;
  createdAt: string;
}

export interface ExamReportData {
  session: SessionDto;
  code: ExamCode;
  scenarioTitle: string;
  attemptStatus: "in_progress" | "completed" | "abandoned";
  stageTimings: StageTiming[];
  evaluation: ExamEvaluationView | null;
  /** True when a stored evaluation exists but cannot be read (unknown shape). */
  evaluationUnreadable: boolean;
}

/** The exam report of an exam session, read under the learner's RLS. */
export async function loadExamReport(
  user: SessionUser,
  session: SessionDto,
): Promise<ExamReportData | null> {
  const supabase = await createSupabaseServerClient();
  const attempt = await supabase
    .from("exam_attempts")
    .select("id, exam_code, scenario_key, status, stage_timings")
    .eq("session_id", session.id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (attempt.error) throw attempt.error;
  const attemptRow = attempt.data;
  if (!attemptRow || !isExamCode(attemptRow.exam_code)) return null;
  const code = attemptRow.exam_code;

  const evaluation = await supabase
    .from("exam_evaluations")
    .select(
      "criteria, total_score, max_score, strengths, weaknesses, recommendations, analysis_model, rubric_version, created_at",
    )
    .eq("attempt_id", attemptRow.id)
    .maybeSingle();
  if (evaluation.error) throw evaluation.error;

  let view: ExamEvaluationView | null = null;
  let evaluationUnreadable = false;
  const row = evaluation.data;
  if (row) {
    const criteria = storedCriteriaSchema.safeParse(row.criteria);
    if (criteria.success) {
      view = {
        criteria: criteria.data,
        totalScore: row.total_score === null ? null : Number(row.total_score),
        maxScore: Number(row.max_score),
        strengths: row.strengths,
        weaknesses: row.weaknesses,
        recommendations: row.recommendations,
        analysisModel: row.analysis_model,
        rubricVersion: row.rubric_version,
        createdAt: row.created_at,
      };
    } else {
      evaluationUnreadable = true;
    }
  }

  const timings = stageTimingsSchema.safeParse(attemptRow.stage_timings ?? []);
  return {
    session,
    code,
    scenarioTitle:
      getScenarios(code).find((item) => item.key === attemptRow.scenario_key)?.title ??
      "Practice scenario",
    attemptStatus: attemptRow.status,
    stageTimings: timings.success ? timings.data : [],
    evaluation: view,
    evaluationUnreadable,
  };
}
