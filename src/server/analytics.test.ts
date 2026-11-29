import { beforeEach, describe, expect, it, vi } from "vitest";

import type { SpeechMetricsInput } from "@/domain/analytics";

import { createFakeSupabase } from "../../tests/helpers/fake-supabase";

let fake = createFakeSupabase();
let cameraConsent = false;
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: async () => fake.client }));
vi.mock("./learner", () => ({
  getPreferences: vi.fn(async () => ({ camera_analysis_enabled: cameraConsent })),
}));

const { saveSpeechAnalytics } = await import("./analytics");

const user = { id: "user-1", email: "m@example.com" };
const metrics: SpeechMetricsInput = {
  studentSpeakingMs: 60_000,
  teacherSpeakingMs: 40_000,
  studentTurns: 6,
  wordsSpoken: 90,
  wordsPerMinute: 90,
  longPauseCount: 1,
  longestPauseMs: 5000,
  avgResponseLatencyMs: 2000,
  nudgesGiven: 0,
  visionObservations: {
    version: 1,
    measuredSeconds: 300,
    inFramePercent: 95,
    partlyOutPercent: 3,
    awayFromScreenPercent: 10,
    mouthMovementWhileSpeakingPercent: 70,
  },
};

beforeEach(() => {
  fake = createFakeSupabase();
  cameraConsent = false;
});

const stored = () =>
  (fake.calls.find((call) => call.table === "speech_analytics")?.payload ?? {}) as Record<
    string,
    unknown
  >;

describe("saveSpeechAnalytics", () => {
  it("keeps camera observations only for lessons and only with consent", async () => {
    cameraConsent = true;
    await saveSpeechAnalytics(user, "s1", metrics, { allowVision: true });
    expect(stored().vision_observations).toEqual(metrics.visionObservations);
  });

  it("drops them without consent", async () => {
    await saveSpeechAnalytics(user, "s1", metrics, { allowVision: true });
    expect(stored().vision_observations).toBeNull();
    expect(stored().words_spoken).toBe(90);
  });

  it("drops them for exams (allowVision off) even with consent", async () => {
    cameraConsent = true;
    await saveSpeechAnalytics(user, "s1", metrics);
    expect(stored().vision_observations).toBeNull();
  });
});
