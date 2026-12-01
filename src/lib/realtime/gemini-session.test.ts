import { describe, expect, it } from "vitest";

import type { SessionPlan } from "@/ai/conversation/types";

import {
  geminiAdapterNotes,
  GEMINI_NEW_SESSION_SECONDS,
  toGeminiLiveConfig,
  toGeminiTokenRequest,
} from "./gemini-session";

const plan: SessionPlan = {
  instructions: "Tu es Claire, professeure de français.",
  speechSpeed: 0.85,
  language: "fr",
  turnDetection: { type: "semantic", eagerness: "low" },
  pauses: { nudgeSeconds: 8, helpSeconds: 20 },
  transcriptionKeywords: ["boulangerie", "croissant"],
  engineVersion: "conv-test",
};
const provider = { model: "gemini-3.8-live", voice: "Erinome" };

describe("toGeminiLiveConfig", () => {
  it("locks audio replies, the voice, the instructions and both transcriptions", () => {
    const config = toGeminiLiveConfig(plan, provider);
    expect(config.responseModalities).toEqual(["AUDIO"]);
    expect(config.speechConfig).toEqual({
      voiceConfig: { prebuiltVoiceConfig: { voiceName: "Erinome" } },
    });
    expect(config.systemInstruction).toMatch(/^Tu es Claire, professeure de français\.\n\n/);
    expect(config.systemInstruction).toContain('"[Classroom note]"');
    expect(config.inputAudioTranscription).toEqual({
      languageCodes: ["fr"],
      customVocabulary: ["boulangerie", "croissant"],
    });
    expect(config.outputAudioTranscription).toEqual({});
    expect(config.contextWindowCompression).toEqual({ slidingWindow: {} });
  });

  it("waits longer for learners who pause (low eagerness)", () => {
    expect(toGeminiLiveConfig(plan, provider).realtimeInputConfig).toEqual({
      automaticActivityDetection: {
        endOfSpeechSensitivity: "END_SENSITIVITY_LOW",
        silenceDurationMs: 2000,
      },
      activityHandling: "START_OF_ACTIVITY_INTERRUPTS",
    });
    const medium = toGeminiLiveConfig(
      { ...plan, turnDetection: { type: "semantic", eagerness: "medium" } },
      provider,
    );
    expect(medium.realtimeInputConfig?.automaticActivityDetection).toEqual({
      endOfSpeechSensitivity: "END_SENSITIVITY_LOW",
      silenceDurationMs: 1600,
    });
  });

  it("never enables emotion-adaptive dialogue, tools or thinking settings", () => {
    const config = toGeminiLiveConfig(plan, provider);
    expect(config).not.toHaveProperty("enableAffectiveDialog");
    expect(config).not.toHaveProperty("tools");
    expect(config).not.toHaveProperty("thinkingConfig");
    expect(config).not.toHaveProperty("proactivity");
  });

  it("caps custom vocabulary at 100 terms and omits it when empty", () => {
    const many = Array.from({ length: 150 }, (_, index) => `mot${index}`);
    expect(
      toGeminiLiveConfig({ ...plan, transcriptionKeywords: many }, provider).inputAudioTranscription
        ?.customVocabulary,
    ).toHaveLength(100);
    expect(
      toGeminiLiveConfig({ ...plan, transcriptionKeywords: [] }, provider).inputAudioTranscription,
    ).toEqual({ languageCodes: ["fr"] });
  });
});

describe("geminiAdapterNotes", () => {
  it("tells the model to wait for unfinished answers", () => {
    const notes = geminiAdapterNotes({ speechSpeed: 1 });
    expect(notes).toContain("stay silent and let them continue");
    expect(notes).toContain("Never cut the learner off");
  });

  it("turns the planned speed into an instruction (no speed parameter in Gemini Live)", () => {
    expect(geminiAdapterNotes({ speechSpeed: 0.85 })).toContain(
      "about 85% of a normal native pace",
    );
    expect(geminiAdapterNotes({ speechSpeed: 1 })).not.toContain("pace");
  });
});

describe("toGeminiTokenRequest", () => {
  it("allows one session, started within a minute, with every set field and tools locked", () => {
    const now = new Date("2026-12-01T10:00:00Z");
    const request = toGeminiTokenRequest(plan, provider, now);
    expect(request.config).toMatchObject({
      uses: 1,
      newSessionExpireTime: new Date(
        now.getTime() + GEMINI_NEW_SESSION_SECONDS * 1000,
      ).toISOString(),
      lockAdditionalFields: ["tools"],
      liveConnectConstraints: { model: "gemini-3.8-live" },
    });
    // Session resumption is left to the browser (it only carries the handle).
    expect(request.config?.liveConnectConstraints?.config).not.toHaveProperty("sessionResumption");
  });
});
