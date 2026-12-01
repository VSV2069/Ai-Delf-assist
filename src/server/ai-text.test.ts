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
    textFallbackModel: "gemini-3.5-flash-lite",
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

describe("geminiStructuredGenerator when the model is overloaded", () => {
  it("answers with the real fallback model and reports which one answered", async () => {
    const { ApiError: GeminiApiError } = await import("@google/genai");
    const generateContent = vi.fn(async ({ model }: { model: string }) => {
      if (model === "gemini-3.8-flash")
        throw new GeminiApiError({ message: "overloaded", status: 503 });
      return { text: JSON.stringify({ ok: true }) };
    });
    vi.doMock("./gemini", async (importOriginal) => ({
      ...(await importOriginal<typeof import("./gemini")>()),
      geminiClient: () => ({ models: { generateContent } }),
    }));
    vi.resetModules();
    const { geminiStructuredGenerator } = await import("./ai-text");
    vi.spyOn(console, "error").mockImplementation(() => {});
    const used: string[] = [];
    const generate = geminiStructuredGenerator(gemini.gemini, z.object({ ok: z.boolean() }), {
      maxOutputTokens: 10,
      timeoutMs: 10,
      onModel: (model) => used.push(model),
    });
    await expect(
      generate({ model: "gemini-3.8-flash", instructions: "i", input: "x" }),
    ).resolves.toEqual({ ok: true });
    expect(used).toEqual(["gemini-3.5-flash-lite"]);
    expect(generateContent).toHaveBeenCalledTimes(2);
    vi.doUnmock("./gemini");
  });
});
