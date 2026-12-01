import "server-only";

import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";

import {
  buildTurnAnalysisRequest,
  shouldAnalyzeTurn,
  turnAnalysisModelSchema,
  validateTurnAnalysis,
  type LiveNote,
  type TurnAnalysisModelOutput,
} from "@/ai/analysis/turn-analysis";
import type { CefrLevel } from "@/domain/cefr";
import type { AnalyzeTurnRequest } from "@/domain/live-notes";
import { resolveAiProvider, type requireGemini } from "@/lib/env/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { textBackend, type StructuredGenerator } from "./ai-text";
import type { SessionUser } from "./auth/session";
import { ApiError } from "./http";
import { getPreferences } from "./learner";
import { enforceRateLimit } from "./rate-limit";
import { getOwnSession, toSessionDto } from "./sessions";

export type TurnAnalyzer = (request: {
  model: string;
  instructions: string;
  input: string;
}) => Promise<TurnAnalysisModelOutput | null>;

/** Same verified Responses call as the reports, kept short for latency. */
function sdkAnalyzer(apiKey: string, baseURL?: string): TurnAnalyzer {
  const client = new OpenAI({ apiKey, baseURL, maxRetries: 0, timeout: 20_000 });
  return async ({ model, instructions, input }) => {
    const response = await client.responses.parse({
      model,
      instructions,
      input,
      text: { format: zodTextFormat(turnAnalysisModelSchema, "turn_analysis") },
      reasoning: { effort: "minimal" },
      max_output_tokens: 800,
      store: false,
    });
    return response.output_parsed;
  };
}

/**
 * Live notes for one finished learner turn of a running lesson. Never for
 * exams. Nothing is stored: the end-of-lesson report records mistakes.
 */
export async function analyzeTurn(
  user: SessionUser,
  sessionId: string,
  request: AnalyzeTurnRequest,
  dependencies: {
    analyze?: (apiKey: string, baseURL?: string) => TurnAnalyzer;
    analyzeGemini?: (
      gemini: ReturnType<typeof requireGemini>,
    ) => StructuredGenerator<TurnAnalysisModelOutput>;
  } = {},
): Promise<LiveNote[]> {
  const session = toSessionDto(await getOwnSession(user, sessionId));
  if (session.kind === "exam" || session.mode === "examiner") {
    throw new ApiError("INVALID_STATE", "Exams are not corrected during the test.");
  }
  if (session.status !== "active") {
    throw new ApiError("INVALID_STATE", "This lesson is not running.");
  }
  if (!shouldAnalyzeTurn(request.text, true)) return [];

  const provider = resolveAiProvider();
  const supabase = await createSupabaseServerClient();
  await enforceRateLimit(supabase, "turnAnalysis");
  const preferences = await getPreferences(user);
  const input = {
    level: session.level as CefrLevel,
    supportLanguage: preferences?.support_language === "fr" ? ("fr" as const) : ("en" as const),
    text: request.text,
    lowConfidenceSpans: request.lowConfidenceSpans,
    previousTeacherText: request.previousTeacherText ?? null,
  };

  const backend = textBackend(
    provider,
    turnAnalysisModelSchema,
    { maxOutputTokens: 800, timeoutMs: 20_000, openaiModel: (openai) => openai.liveAnalysisModel },
    { openai: dependencies.analyze ?? sdkAnalyzer, gemini: dependencies.analyzeGemini },
  );
  let raw: TurnAnalysisModelOutput | null;
  try {
    raw = await backend.generate({ model: backend.model, ...buildTurnAnalysisRequest(input) });
  } catch (error) {
    throw backend.toError(error);
  }
  const parsed = raw ? turnAnalysisModelSchema.safeParse(raw) : null;
  if (!parsed?.success) return [];
  return validateTurnAnalysis(parsed.data, input);
}
