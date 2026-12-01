import "server-only";

import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";

import {
  buildExamEvaluationRequest,
  emptyExamEvaluation,
  EXAM_FEEDBACK_ENGINE_VERSION,
  examEvaluationModelSchema,
  examLearnerWordCount,
  MIN_WORDS_FOR_EXAM,
  segmentByStage,
  validateExamEvaluation,
  type ExamEvaluationInput,
  type ExamEvaluationModelOutput,
  type ExamTurn,
  type ValidatedExamEvaluation,
} from "@/ai/exam/evaluation";
import type { StageTiming } from "@/ai/exam/exam-machine";
import type { EvaluateRequest } from "@/domain/reports";
import type { SessionDto } from "@/domain/sessions";
import { getExam, getScenarios, isExamCode } from "@/exams";
import { resolveAiProvider, type requireGemini } from "@/lib/env/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { textBackend, type StructuredGenerator } from "./ai-text";
import type { SessionUser } from "./auth/session";
import { stageTimingsSchema } from "./exam-sessions";
import { ApiError } from "./http";
import { getPreferences } from "./learner";
import { enforceRateLimit } from "./rate-limit";
import { loadStoredTurns } from "./transcripts";

export type ExamGenerator = (request: {
  model: string;
  instructions: string;
  input: string;
}) => Promise<ExamEvaluationModelOutput | null>;

/** Responses API call with a Zod-typed structured output (same call as lesson feedback). */
function sdkExamGenerator(apiKey: string, baseURL?: string): ExamGenerator {
  const client = new OpenAI({ apiKey, baseURL, maxRetries: 1, timeout: 120_000 });
  return async ({ model, instructions, input }) => {
    const response = await client.responses.parse({
      model,
      instructions,
      input,
      text: { format: zodTextFormat(examEvaluationModelSchema, "exam_evaluation") },
      reasoning: { effort: "low" },
      max_output_tokens: 6000,
      store: false,
    });
    return response.output_parsed;
  };
}

/** Stored timings, tolerating rows written before positions were recorded. */
function readTimings(value: Json | null): StageTiming[] {
  const parsed = stageTimingsSchema.safeParse(value ?? []);
  return parsed.success ? parsed.data : [];
}

/**
 * Rates a completed exam simulation against its rubric (once). Uses the
 * stored transcript, or — with transcripts off — the turns sent with the
 * request, used once and never stored. Written with the secret-key client so
 * learners can't forge a score. The result is a practice estimate.
 */
export async function evaluateExam(
  user: SessionUser,
  session: SessionDto,
  request: EvaluateRequest,
  dependencies: {
    generateExam?: (apiKey: string, baseURL?: string) => ExamGenerator;
    generateExamGemini?: (
      gemini: ReturnType<typeof requireGemini>,
    ) => StructuredGenerator<ExamEvaluationModelOutput>;
  } = {},
): Promise<{ created: boolean }> {
  const supabase = await createSupabaseServerClient();
  const attemptResult = await supabase
    .from("exam_attempts")
    .select("id, exam_code, scenario_key, status, stage_timings")
    .eq("session_id", session.id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (attemptResult.error) throw attemptResult.error;
  const attempt = attemptResult.data;
  if (!attempt || !isExamCode(attempt.exam_code)) {
    throw new ApiError("NOT_FOUND", "Exam not found.");
  }
  if (session.status !== "completed" || attempt.status !== "completed") {
    throw new ApiError("INVALID_STATE", "Only completed simulations are rated.", {
      details: { status: attempt.status },
    });
  }

  const existing = await supabase
    .from("exam_evaluations")
    .select("id")
    .eq("attempt_id", attempt.id)
    .maybeSingle();
  if (existing.error) throw existing.error;
  if (existing.data) return { created: false };

  // Fail fast with a 503 naming the missing variable, before using the budget.
  const provider = resolveAiProvider();
  const admin = createSupabaseAdminClient();
  await enforceRateLimit(supabase, "evaluation");

  const exam = getExam(attempt.exam_code);
  const scenario = getScenarios(attempt.exam_code).find(
    (item) => item.key === attempt.scenario_key,
  );
  const [preferences, stored] = await Promise.all([
    getPreferences(user),
    loadStoredTurns(supabase, session.id),
  ]);
  const storeTranscripts = preferences?.store_transcripts ?? true;
  const turns: ExamTurn[] =
    stored.length > 0
      ? stored
      : !storeTranscripts
        ? (request.turns ?? []).map((turn, index) => ({
            role: turn.role,
            text: turn.text,
            sequence: turn.sequence ?? index,
            // Absent = confidence unknown (kept as such).
            lowConfidenceSpans: turn.lowConfidenceSpans ?? null,
          }))
        : [];

  const segmented = segmentByStage(turns, readTimings(attempt.stage_timings));
  const input: ExamEvaluationInput = {
    exam,
    scenarioTitle: scenario?.title ?? exam.name,
    supportLanguage: preferences?.support_language === "fr" ? "fr" : "en",
    ...segmented,
  };

  let evaluation: ValidatedExamEvaluation;
  let model = "none";
  if (examLearnerWordCount(segmented.turns) < MIN_WORDS_FOR_EXAM) {
    evaluation = emptyExamEvaluation(input);
  } else {
    const backend = textBackend(
      provider,
      examEvaluationModelSchema,
      { maxOutputTokens: 6000, timeoutMs: 120_000 },
      {
        openai: dependencies.generateExam ?? sdkExamGenerator,
        gemini: dependencies.generateExamGemini,
      },
    );
    let raw: ExamEvaluationModelOutput | null;
    try {
      raw = await backend.generate({ model: backend.model, ...buildExamEvaluationRequest(input) });
    } catch (error) {
      throw backend.toError(error);
    }
    const parsed = raw ? examEvaluationModelSchema.safeParse(raw) : null;
    if (!parsed?.success) {
      throw new ApiError(
        "PROVIDER_ERROR",
        "Your exam feedback could not be generated. Please try again.",
      );
    }
    evaluation = validateExamEvaluation(parsed.data, input, { evidenceStored: storeTranscripts });
    model = backend.model;
  }

  const inserted = await admin.from("exam_evaluations").insert({
    attempt_id: attempt.id,
    user_id: user.id,
    rubric_version: `${exam.rubric.version}/${EXAM_FEEDBACK_ENGINE_VERSION}`,
    total_score: evaluation.totalScore,
    max_score: evaluation.maxScore,
    criteria: evaluation.criteria as unknown as Json,
    strengths: evaluation.strengths,
    weaknesses: evaluation.weaknesses,
    recommendations: evaluation.recommendations,
    analysis_model: model,
  });
  if (inserted.error) {
    // Another request wrote it first.
    if (inserted.error.code === "23505") return { created: false };
    throw inserted.error;
  }
  return { created: true };
}
