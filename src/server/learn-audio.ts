import "server-only";

import { pronunciationScript } from "@/domain/materials";
import { resolveAiProvider, TTS_DEFAULTS, type requireGemini } from "@/lib/env/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { geminiSynthesizer, toGeminiProviderError } from "./gemini";
import { ApiError } from "./http";
import { getMaterial } from "./learn";
import { toProviderError } from "./openai-errors";
import { enforceRateLimit } from "./rate-limit";
import { sdkSynthesizer, type ExamAudio, type SpeechSynthesizer } from "./tts";

const STYLE = {
  listening:
    "Lis ce texte en français avec un débit naturel et une diction claire, comme dans un enregistrement de la vie quotidienne.",
  pronunciation:
    "Lis lentement et très distinctement, avec une courte pause entre chaque mot, pour un apprenant qui répète après toi.",
} as const;

/**
 * Model audio for a Learning Center listening or pronunciation material,
 * read by text-to-speech from its original script (published materials only).
 */
export async function synthesizeMaterialAudio(
  kind: "listening" | "pronunciation",
  slug: string,
  dependencies: {
    synthesize?: (apiKey: string, baseURL?: string) => SpeechSynthesizer;
    synthesizeGemini?: (gemini: ReturnType<typeof requireGemini>) => SpeechSynthesizer;
  } = {},
): Promise<ExamAudio> {
  const material = await getMaterial(kind, slug);
  if (!material) throw new ApiError("NOT_FOUND", "This recording is not available.");
  const input =
    material.content.type === "listening"
      ? material.content.scriptFr
      : material.content.type === "pronunciation"
        ? pronunciationScript(material.content)
        : null;
  if (!input) throw new ApiError("NOT_FOUND", "This recording is not available.");

  const provider = resolveAiProvider();
  await enforceRateLimit(await createSupabaseServerClient(), "learnAudio");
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
      input,
      instructions: STYLE[kind],
    });
  } catch (error) {
    throw speech.toError(error);
  }
}
