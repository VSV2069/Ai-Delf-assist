import "server-only";

import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";

import {
  buildFeedbackRequest,
  emptyReport,
  FEEDBACK_ENGINE_VERSION,
  feedbackModelSchema,
  learnerWordCount,
  MIN_WORDS_FOR_FEEDBACK,
  validateFeedback,
  type FeedbackInput,
  type FeedbackModelOutput,
  type FeedbackTurn,
  type ValidatedReport,
} from "@/ai/evaluation/learning-feedback";
import type { CefrLevel } from "@/domain/cefr";
import type { EvaluateRequest } from "@/domain/reports";
import { resolveAiProvider, type requireGemini } from "@/lib/env/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { textBackend, type StructuredGenerator } from "./ai-text";
import type { SessionUser } from "./auth/session";
import { ApiError } from "./http";
import { getPreferences } from "./learner";
import { getProfile } from "./profiles";
import { enforceRateLimit } from "./rate-limit";
import { evaluateExam, type ExamGenerator } from "./exam-evaluation";
import type { ExamEvaluationModelOutput } from "@/ai/exam/evaluation";
import { getOwnSession, toSessionDto } from "./sessions";
import { loadStoredTurns } from "./transcripts";

export type FeedbackGenerator = (request: {
  model: string;
  instructions: string;
  input: string;
}) => Promise<FeedbackModelOutput | null>;

export interface EvaluationDependencies {
  /** Injected in tests; defaults to the Responses API with structured output. */
  generate?: (apiKey: string, baseURL?: string) => FeedbackGenerator;
  /** Same, for exam simulations. */
  generateExam?: (apiKey: string, baseURL?: string) => ExamGenerator;
  /** Gemini equivalents (default: generateContent with a JSON schema). */
  generateGemini?: (
    gemini: ReturnType<typeof requireGemini>,
  ) => StructuredGenerator<FeedbackModelOutput>;
  generateExamGemini?: (
    gemini: ReturnType<typeof requireGemini>,
  ) => StructuredGenerator<ExamEvaluationModelOutput>;
}

/** Responses API call with a Zod-typed structured output (verified in the SDK). */
function sdkGenerator(apiKey: string, baseURL?: string): FeedbackGenerator {
  const client = new OpenAI({ apiKey, baseURL, maxRetries: 1, timeout: 90_000 });
  return async ({ model, instructions, input }) => {
    const response = await client.responses.parse({
      model,
      instructions,
      input,
      text: { format: zodTextFormat(feedbackModelSchema, "learning_feedback") },
      reasoning: { effort: "low" },
      max_output_tokens: 6000,
      // Don't keep the conversation at the provider beyond the request.
      store: false,
    });
    return response.output_parsed;
  };
}

const KIND_LABELS = {
  lesson: "Lesson",
  practice: "Free speaking practice",
  placement: "Placement conversation",
  exam: "Exam simulation",
} as const;

export interface EvaluationResult {
  /** False when a report already existed (idempotent). */
  created: boolean;
}

/**
 * Writes the learning report for a completed session (once). Reads the stored
 * transcript under the learner's RLS, or — when transcripts are off — uses
 * the turns sent with the request without storing them. AI results are
 * written with the secret-key client, so learners can't forge them.
 */
export async function evaluateSession(
  user: SessionUser,
  sessionId: string,
  request: EvaluateRequest,
  dependencies: EvaluationDependencies = {},
): Promise<EvaluationResult> {
  const session = toSessionDto(await getOwnSession(user, sessionId));
  // Exam simulations are rated against their rubric instead.
  if (session.kind === "exam") return evaluateExam(user, session, request, dependencies);
  if (session.status !== "completed") {
    throw new ApiError("INVALID_STATE", "Finish the lesson first to get your report.", {
      details: { status: session.status },
    });
  }

  const supabase = await createSupabaseServerClient();
  const existing = await supabase
    .from("session_reports")
    .select("id")
    .eq("session_id", sessionId)
    .maybeSingle();
  if (existing.error) throw existing.error;
  if (existing.data) return { created: false };

  // Fail fast with a 503 naming the missing variable, before using the budget.
  const provider = resolveAiProvider();
  const admin = createSupabaseAdminClient();
  await enforceRateLimit(supabase, "evaluation");

  const [profile, preferences, material, stored] = await Promise.all([
    getProfile(user),
    getPreferences(user),
    session.materialId
      ? supabase
          .from("learning_materials")
          .select("title")
          .eq("id", session.materialId)
          .maybeSingle()
          .then(({ data }) => data)
      : Promise.resolve(null),
    loadStoredTurns(supabase, sessionId),
  ]);

  const storeTranscripts = preferences?.store_transcripts ?? true;
  const turns: FeedbackTurn[] =
    stored.length > 0 ? stored : !storeTranscripts ? (request.turns ?? []) : [];

  const input: FeedbackInput = {
    level: session.level as CefrLevel,
    targetLevel: (profile?.target_level ?? session.level) as CefrLevel,
    mode: session.mode,
    activityTitle: material?.title ?? session.topic ?? KIND_LABELS[session.kind],
    supportLanguage: preferences?.support_language === "fr" ? "fr" : "en",
    turns,
  };

  let report: ValidatedReport;
  let model = "none";
  if (learnerWordCount(turns) < MIN_WORDS_FOR_FEEDBACK) {
    report = emptyReport(input, { evidenceStored: storeTranscripts });
  } else {
    const backend = textBackend(
      provider,
      feedbackModelSchema,
      { maxOutputTokens: 6000, timeoutMs: 90_000 },
      { openai: dependencies.generate ?? sdkGenerator, gemini: dependencies.generateGemini },
    );
    let raw: FeedbackModelOutput | null;
    try {
      raw = await backend.generate({ model: backend.model, ...buildFeedbackRequest(input) });
    } catch (error) {
      throw backend.toError(error);
    }
    const parsed = raw ? feedbackModelSchema.safeParse(raw) : null;
    if (!parsed?.success) {
      throw new ApiError(
        "PROVIDER_ERROR",
        "Your feedback could not be generated. Please try again.",
      );
    }
    report = validateFeedback(parsed.data, input, {
      evidenceStored: storeTranscripts,
      // Gemini transcripts carry no confidence: corrections are labelled as unverified.
      unverifiedTranscript: provider.name === "gemini",
    });
    model = backend.model;
  }

  const inserted = await admin.from("session_reports").insert({
    session_id: sessionId,
    user_id: user.id,
    summary: report.summary,
    metrics: report.metrics as unknown as Json,
    strengths: report.strengths,
    improvements: report.improvements,
    recommended_next: (report.recommendedNext ?? null) as unknown as Json,
    analysis_model: model,
    engine_version: FEEDBACK_ENGINE_VERSION,
  });
  if (inserted.error) {
    // Another request wrote it first.
    if (inserted.error.code === "23505") return { created: false };
    throw inserted.error;
  }

  if (report.corrections.length > 0) {
    const { error } = await admin.from("grammar_errors").insert(
      report.corrections.map((correction) => ({
        user_id: user.id,
        session_id: sessionId,
        category: correction.category,
        rule_key: correction.ruleKey,
        original_text: correction.original,
        corrected_text: correction.corrected,
        explanation: correction.explanation,
        severity: correction.severity,
        confidence: correction.confidence,
      })),
    );
    if (error) throw error;
  }
  return { created: true };
}
