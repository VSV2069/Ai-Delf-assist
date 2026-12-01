import "server-only";

import { getServerEnv, resolveAiProvider, type ServerEnv } from "./server";

export interface AiDisclosure {
  /** Who processes voice and text for the AI features, as named to learners. */
  processor: "OpenAI" | "Google (Gemini API)" | null;
  /**
   * Gemini API free tier (Google "Unpaid Services"): Google may use inputs and
   * outputs to improve its products and human reviewers may read them. Shown
   * before every lesson and exam, and on the privacy page.
   */
  freeTierNotice: string | null;
}

export const GEMINI_FREE_TIER_NOTICE =
  "This deployment uses Google’s free Gemini API tier: Google may use what you say and the transcripts to improve its products, and human reviewers may read them. Don’t share personal or sensitive information.";

/** Plain-language facts about the configured AI provider (no secrets). */
export function aiDisclosure(env: ServerEnv = getServerEnv()): AiDisclosure {
  let provider: ReturnType<typeof resolveAiProvider>;
  try {
    provider = resolveAiProvider(env);
  } catch {
    return { processor: null, freeTierNotice: null };
  }
  if (provider.name === "openai") return { processor: "OpenAI", freeTierNotice: null };
  return {
    processor: "Google (Gemini API)",
    freeTierNotice: env.GEMINI_BILLING === "paid" ? null : GEMINI_FREE_TIER_NOTICE,
  };
}
