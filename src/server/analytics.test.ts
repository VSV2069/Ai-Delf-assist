import { beforeEach, describe, expect, it, vi } from "vitest";

import type { SpeechMetricsInput } from "@/domain/analytics";

import { createFakeSupabase } from "../../tests/helpers/fake-supabase";

let fake = createFakeSupabase();
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: async () => fake.client }));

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
};

beforeEach(() => {
  fake = createFakeSupabase();
});

const stored = () =>
  (fake.calls.find((call) => call.table === "speech_analytics")?.payload ?? {}) as Record<
    string,
    unknown
  >;

describe("saveSpeechAnalytics", () => {
  it("stores the speech metrics and never anything visual", async () => {
    await saveSpeechAnalytics(user, "s1", metrics);
    expect(stored().words_spoken).toBe(90);
    expect(stored().vision_observations).toBeNull();
  });
});
