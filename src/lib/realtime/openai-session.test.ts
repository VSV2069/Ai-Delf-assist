import { describe, expect, it } from "vitest";

import type { SessionPlan } from "@/ai/conversation/types";

import { CLIENT_SECRET_TTL_SECONDS, toOpenAIClientSecretRequest } from "./openai-session";

const plan: SessionPlan = {
  instructions: "# Role\nYou are Camille…",
  speechSpeed: 0.9,
  language: "fr",
  turnDetection: { type: "semantic", eagerness: "low" },
  pauses: { nudgeSeconds: 8, helpSeconds: 20 },
  transcriptionKeywords: ["marché", "légumes"],
  engineVersion: "conv-test",
};

const config = { model: "gpt-realtime-2.1", voice: "marin", transcriptionModel: "gpt-transcribe" };

describe("toOpenAIClientSecretRequest", () => {
  it("builds a realtime session with French transcription, logprobs and semantic VAD", () => {
    const request = toOpenAIClientSecretRequest(plan, config);
    expect(request.expires_after).toEqual({
      anchor: "created_at",
      seconds: CLIENT_SECRET_TTL_SECONDS,
    });
    expect(request.session).toMatchObject({
      type: "realtime",
      model: "gpt-realtime-2.1",
      instructions: plan.instructions,
      include: ["item.input_audio_transcription.logprobs"],
      audio: {
        input: {
          transcription: {
            model: "gpt-transcribe",
            language: "fr",
            keywords: ["marché", "légumes"],
          },
          turn_detection: {
            type: "semantic_vad",
            eagerness: "low",
            create_response: true,
            interrupt_response: true,
          },
        },
        output: { voice: "marin", speed: 0.9 },
      },
    });
  });

  it("omits keywords when there are none", () => {
    const request = toOpenAIClientSecretRequest({ ...plan, transcriptionKeywords: [] }, config);
    const session = request.session;
    if (session?.type !== "realtime") throw new Error("expected a realtime session");
    expect(session.audio?.input?.transcription).not.toHaveProperty("keywords");
  });

  it("never contains the permanent API key", () => {
    expect(JSON.stringify(toOpenAIClientSecretRequest(plan, config))).not.toMatch(/sk-/);
  });
});
