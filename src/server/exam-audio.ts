import "server-only";

import { getExam, getScenarios, isExamCode } from "@/exams";
import { resolveAiProvider, TTS_DEFAULTS, type requireGemini } from "@/lib/env/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { SessionUser } from "./auth/session";
import { geminiSynthesizer, toGeminiProviderError } from "./gemini";
import { ApiError } from "./http";
import { sdkSynthesizer, type ExamAudio, type SpeechSynthesizer } from "./tts";
import { toProviderError } from "./openai-errors";
import { enforceRateLimit } from "./rate-limit";
import { getOwnSession, toSessionDto } from "./sessions";

export type { ExamAudio, SpeechSynthesizer } from "./tts";

const READING_STYLE =
  "Lis ce texte en français comme un animateur de radio publique : débit naturel, diction claire, ton posé et neutre.";

/**
 * Reads the attempt's audio document (an original practice script) with
 * text-to-speech, before the examiner connects. Only the audio reaches the
 * browser — the script stays on the server, as in the real test.
 */
export async function synthesizeExamAudio(
  user: SessionUser,
  sessionId: string,
  dependencies: {
    synthesize?: (apiKey: string, baseURL?: string) => SpeechSynthesizer;
    synthesizeGemini?: (gemini: ReturnType<typeof requireGemini>) => SpeechSynthesizer;
  } = {},
): Promise<ExamAudio> {
  const session = toSessionDto(await getOwnSession(user, sessionId));
  if (session.kind !== "exam") throw new ApiError("NOT_FOUND", "Exam not found.");
  const supabase = await createSupabaseServerClient();
  const attempt = await supabase
    .from("exam_attempts")
    .select("exam_code, scenario_key, status")
    .eq("session_id", sessionId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (attempt.error) throw attempt.error;
  if (!attempt.data || !isExamCode(attempt.data.exam_code)) {
    throw new ApiError("NOT_FOUND", "Exam not found.");
  }
  // The document is heard before the test starts, never again afterwards.
  if (attempt.data.status !== "in_progress" || session.status !== "created") {
    throw new ApiError("INVALID_STATE", "The audio document is only available before the test.");
  }
  const exam = getExam(attempt.data.exam_code);
  const scenario = getScenarios(exam.code).find((item) => item.key === attempt.data!.scenario_key);
  const material = exam.preparation.forStages
    .map((key) => scenario?.stages[key])
    .find((item) => item?.type === "audio_document");
  if (exam.preparation.listenings === 0 || material?.type !== "audio_document") {
    throw new ApiError("NOT_FOUND", "This simulation has no audio document.");
  }

  // 503 naming the variable before spending the budget.
  const provider = resolveAiProvider();
  await enforceRateLimit(supabase, "examAudio");
  const speech =
    provider.name === "gemini"
      ? {
          synthesize: (dependencies.synthesizeGemini ?? geminiSynthesizer)(provider.gemini),
          model: provider.gemini.ttsModel,
          voice: provider.gemini.ttsVoice,
          toError: (error: unknown) => toGeminiProviderError(error, "audio"),
        }
      : {
          synthesize: (dependencies.synthesize ?? sdkSynthesizer)(
            provider.openai.apiKey,
            provider.openai.baseURL,
          ),
          model: provider.openai.ttsModel,
          voice: TTS_DEFAULTS.voice,
          toError: (error: unknown) => toProviderError(error, "audio"),
        };
  try {
    return await speech.synthesize({
      model: speech.model,
      voice: speech.voice,
      input: material.scriptFr,
      instructions: READING_STYLE,
    });
  } catch (error) {
    throw speech.toError(error);
  }
}
