import { describe, expect, it } from "vitest";

import { aiDisclosure, GEMINI_FREE_TIER_NOTICE } from "./ai-disclosure";
import type { ServerEnv } from "./server";

const env = (overrides: Partial<ServerEnv>) =>
  ({ AI_PROVIDER: "auto", GEMINI_BILLING: "free", ...overrides }) as ServerEnv;

describe("aiDisclosure", () => {
  it("names no processor when nothing is configured", () => {
    expect(aiDisclosure(env({}))).toEqual({ processor: null, freeTierNotice: null });
  });

  it("names OpenAI without a free-tier notice", () => {
    expect(aiDisclosure(env({ OPENAI_API_KEY: "o" }))).toEqual({
      processor: "OpenAI",
      freeTierNotice: null,
    });
  });

  it("warns learners on the Gemini free tier, the default until billing is declared", () => {
    expect(aiDisclosure(env({ GEMINI_API_KEY: "g" }))).toEqual({
      processor: "Google (Gemini API)",
      freeTierNotice: GEMINI_FREE_TIER_NOTICE,
    });
    expect(
      aiDisclosure(env({ GEMINI_API_KEY: "g", GEMINI_BILLING: "paid" })).freeTierNotice,
    ).toBeNull();
  });
});
