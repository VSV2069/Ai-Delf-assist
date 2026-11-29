import "server-only";

import { pronunciationScript } from "@/domain/materials";
import { requireOpenAI, TTS_DEFAULTS } from "@/lib/env/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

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
  dependencies: { synthesize?: (apiKey: string, baseURL?: string) => SpeechSynthesizer } = {},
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

  const openai = requireOpenAI();
  await enforceRateLimit(await createSupabaseServerClient(), "learnAudio");
  const synthesize = (dependencies.synthesize ?? sdkSynthesizer)(openai.apiKey, openai.baseURL);
  try {
    return await synthesize({
      model: openai.ttsModel,
      voice: TTS_DEFAULTS.voice,
      input,
      instructions: STYLE[kind],
    });
  } catch (error) {
    throw toProviderError(error, "audio");
  }
}
