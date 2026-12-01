import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { examEvaluationModelSchema } from "@/ai/exam/evaluation";
import type { AiProvider } from "@/lib/env/server";

import { textBackend, toGeminiJsonSchema } from "./ai-text";

const gemini: Extract<AiProvider, { name: "gemini" }> = {
  name: "gemini",
  gemini: {
    apiKey: "g",
    liveModel: "gemini-3.8-live",
    liveVoice: "Erinome",
    textModel: "gemini-3.8-flash",
    ttsModel: "gemini-3.8-flash-tts",
    ttsVoice: "Charon",
    baseUrl: undefined,
  },
};

describe("toGeminiJsonSchema", () => {
  it("uses type arrays for nullable values and drops what Gemini doesn't need", () => {
    const schema = toGeminiJsonSchema(z.object({ level: z.int().nullable(), note: z.string() }));
    expect(schema).toEqual({
      type: "object",
      properties: { level: { type: ["integer", "null"] }, note: { type: "string" } },
      required: ["level", "note"],
      additionalProperties: false,
    });
  });

  it("converts the exam rating schema without anyOf", () => {
    const json = JSON.stringify(toGeminiJsonSchema(examEvaluationModelSchema));
    expect(json).not.toContain("anyOf");
    expect(json).not.toContain("$schema");
    expect(json).toContain('"levelIndex":{"type":["integer","null"]}');
  });
});

describe("textBackend", () => {
  const schema = z.object({ ok: z.boolean() });

  it("uses the injected Gemini generator, the Gemini text model and Gemini error mapping", async () => {
    const generate = vi.fn(async () => ({ ok: true }));
    const backend = textBackend(
      gemini,
      schema,
      { maxOutputTokens: 10, timeoutMs: 10 },
      {
        openai: () => {
          throw new Error("OpenAI must not be used");
        },
        gemini: () => generate,
      },
    );
    expect(backend.model).toBe("gemini-3.8-flash");
    await expect(
      backend.generate({ model: backend.model, instructions: "i", input: "x" }),
    ).resolves.toEqual({ ok: true });
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(backend.toError(new Error("boom")).code).toBe("PROVIDER_ERROR");
  });

  it("keeps the feature's OpenAI call and model for OpenAI", () => {
    const openaiFactory = vi.fn(() => async () => null);
    const backend = textBackend(
      {
        name: "openai",
        openai: {
          apiKey: "o",
          realtimeModel: "r",
          voice: "v",
          transcriptionModel: "t",
          analysisModel: "gpt-5.5",
          ttsModel: "tts",
          liveAnalysisModel: "live",
          baseURL: undefined,
        },
      },
      schema,
      { maxOutputTokens: 10, timeoutMs: 10, openaiModel: (openai) => openai.liveAnalysisModel },
      { openai: openaiFactory },
    );
    expect(openaiFactory).toHaveBeenCalledWith("o", undefined);
    expect(backend.model).toBe("live");
  });
});
