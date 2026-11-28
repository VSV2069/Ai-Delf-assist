import type { ClientSecretCreateParams } from "openai/resources/realtime/client-secrets";

import type { SessionPlan } from "@/ai/conversation/types";

export interface RealtimeProviderConfig {
  model: string;
  voice: string;
  transcriptionModel: string;
}

/**
 * How long a minted client secret can start connections (SDK range 10–7200 s,
 * default 600). A secret can open several sessions until it expires, so keep
 * it short: the browser uses it once, immediately; reconnects mint a new one.
 */
export const CLIENT_SECRET_TTL_SECONDS = 120;

/**
 * Maps the engine's provider-independent plan to an OpenAI Realtime session.
 * Field names are typed by the official SDK, so a renamed or removed field
 * fails `npm run typecheck`.
 */
export function toOpenAIClientSecretRequest(
  plan: SessionPlan,
  config: RealtimeProviderConfig,
): ClientSecretCreateParams {
  return {
    expires_after: { anchor: "created_at", seconds: CLIENT_SECRET_TTL_SECONDS },
    session: {
      type: "realtime",
      model: config.model,
      instructions: plan.instructions,
      output_modalities: ["audio"],
      // ASR confidence lets us avoid marking misheard words as mistakes.
      include: ["item.input_audio_transcription.logprobs"],
      audio: {
        input: {
          noise_reduction: { type: "near_field" },
          transcription: {
            model: config.transcriptionModel,
            language: plan.language,
            ...(plan.transcriptionKeywords.length > 0
              ? { keywords: plan.transcriptionKeywords }
              : {}),
          },
          turn_detection: {
            type: "semantic_vad",
            eagerness: plan.turnDetection.eagerness,
            create_response: true,
            interrupt_response: true,
          },
        },
        output: {
          voice: config.voice,
          speed: plan.speechSpeed,
        },
      },
    },
  };
}
