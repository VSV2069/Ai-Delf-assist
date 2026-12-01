import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getScenarios } from "@/exams";
import { resetServerEnvCache } from "@/lib/env/server";

import { createFakeSupabase } from "../../tests/helpers/fake-supabase";

let fake = createFakeSupabase();
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: async () => fake.client }));

const { synthesizeExamAudio } = await import("./exam-audio");

const user = { id: "user-1", email: "m@example.com" };
const SESSION_ID = "6f9619ff-8b86-4d11-b42d-00c04fc964ff";
const c2Scenario = getScenarios("dalf_c2")[0]!;
const b1Scenario = getScenarios("delf_b1")[0]!;
const sessionRow = (status = "created") => ({
  id: SESSION_ID,
  kind: "exam",
  mode: "examiner",
  level: "C2",
  status,
  material_id: null,
  topic: null,
  started_at: null,
  ended_at: null,
  duration_seconds: null,
});
const allowed = {
  data: [{ allowed: true, remaining: 5, reset_at: new Date(Date.now() + 3600_000).toISOString() }],
  error: null,
};

function arrange(options: { session?: string; attempt?: Record<string, unknown> } = {}) {
  fake.queue("learning_sessions", "select", { data: sessionRow(options.session), error: null });
  fake.queue("exam_attempts", "select", {
    data: {
      exam_code: "dalf_c2",
      scenario_key: c2Scenario.key,
      status: "in_progress",
      ...options.attempt,
    },
    error: null,
  });
  fake.rpcResult("consume_rate_limit", allowed);
}

let synthesize: ReturnType<typeof vi.fn>;
const deps = () => ({ synthesize: () => synthesize as never });

beforeEach(() => {
  fake = createFakeSupabase();
  synthesize = vi.fn(async () => ({ audio: new ArrayBuffer(8), contentType: "audio/mpeg" }));
  vi.stubEnv("OPENAI_API_KEY", "sk-test");
  resetServerEnvCache();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  resetServerEnvCache();
});

describe("synthesizeExamAudio", () => {
  it("reads the scenario's original script with the TTS model and a distinct voice", async () => {
    arrange();
    const result = await synthesizeExamAudio(user, SESSION_ID, deps());
    expect(result.contentType).toBe("audio/mpeg");
    const material = c2Scenario.stages.compte_rendu;
    expect(material?.type).toBe("audio_document");
    expect(synthesize).toHaveBeenCalledWith(
      expect.objectContaining({
        model: "gpt-4o-mini-tts",
        voice: "cedar",
        input: material?.type === "audio_document" ? material.scriptFr : "",
      }),
    );
    expect(fake.client.rpc).toHaveBeenCalledWith("consume_rate_limit", expect.anything());
  });

  it("uses Gemini text-to-speech with its own voice when Gemini is the provider", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    vi.stubEnv("GEMINI_API_KEY", "gemini-test");
    resetServerEnvCache();
    arrange();
    const gemini = vi.fn(async () => ({ audio: new ArrayBuffer(8), contentType: "audio/wav" }));
    const result = await synthesizeExamAudio(user, SESSION_ID, {
      synthesizeGemini: () => gemini as never,
    });
    expect(result.contentType).toBe("audio/wav");
    expect(synthesize).not.toHaveBeenCalled();
    expect(gemini).toHaveBeenCalledWith(
      expect.objectContaining({ model: "gemini-3.8-flash-tts", voice: "Charon" }),
    );
  });

  it("is only available before the test starts", async () => {
    arrange({ session: "active" });
    await expect(synthesizeExamAudio(user, SESSION_ID, deps())).rejects.toMatchObject({
      code: "INVALID_STATE",
    });
    expect(synthesize).not.toHaveBeenCalled();
  });

  it("refuses simulations without an audio document", async () => {
    arrange({ attempt: { exam_code: "delf_b1", scenario_key: b1Scenario.key } });
    await expect(synthesizeExamAudio(user, SESSION_ID, deps())).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect(synthesize).not.toHaveBeenCalled();
  });

  it("names the missing key before spending the rate-limit budget", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    resetServerEnvCache();
    arrange();
    await expect(synthesizeExamAudio(user, SESSION_ID, deps())).rejects.toMatchObject({
      name: "MissingConfigurationError",
    });
    expect(fake.client.rpc).not.toHaveBeenCalled();
  });

  it("maps provider failures to a user-safe error", async () => {
    arrange();
    synthesize.mockRejectedValue(new Error("socket hang up"));
    await expect(synthesizeExamAudio(user, SESSION_ID, deps())).rejects.toMatchObject({
      code: "PROVIDER_ERROR",
      message: "The audio document could not be prepared. Please try again.",
    });
  });
});
