import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { resetServerEnvCache } from "@/lib/env/server";

const refresh = vi.fn();
vi.mock("next/cache", () => ({ refresh: () => refresh() }));
const user = { id: "user-1", email: "m@example.com" };
vi.mock("@/server/learner", () => ({
  requireOnboardedLearner: vi.fn(async () => ({ user, profile: { current_level: "B1" } })),
}));
const createLearningSession = vi.fn();
const transitionSession = vi.fn();
const saveSpeechAnalytics = vi.fn(async () => {});
vi.mock("@/server/analytics", () => ({
  saveSpeechAnalytics: (...args: unknown[]) => saveSpeechAnalytics(...(args as [])),
}));
vi.mock("@/server/sessions", () => ({
  createLearningSession: (...args: unknown[]) => createLearningSession(...args),
  transitionSession: (...args: unknown[]) => transitionSession(...args),
}));

const { startSessionAction, markSessionLiveAction, completeSessionAction } =
  await import("./actions");
const { ApiError } = await import("@/server/http");

const SESSION_ID = "6f9619ff-8b86-4d11-b42d-00c04fc964ff";

beforeEach(() => {
  refresh.mockReset();
  createLearningSession.mockReset().mockResolvedValue({ id: SESSION_ID });
  transitionSession.mockReset();
  vi.stubEnv("OPENAI_API_KEY", "sk-test");
  resetServerEnvCache();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  resetServerEnvCache();
});

describe("startSessionAction", () => {
  it("creates a session at the learner's level and refreshes kept routes", async () => {
    await expect(startSessionAction({ kind: "practice" })).resolves.toEqual({
      ok: true,
      data: { sessionId: SESSION_ID },
    });
    expect(createLearningSession).toHaveBeenCalledWith(user, "B1", { kind: "practice" });
    expect(refresh).toHaveBeenCalled();
  });

  it("does not create sessions that could never connect", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    resetServerEnvCache();
    const result = await startSessionAction({ kind: "practice" });
    expect(result).toMatchObject({ ok: false, message: expect.stringMatching(/not configured/) });
    expect(createLearningSession).not.toHaveBeenCalled();
  });

  it("validates input and surfaces user-safe errors", async () => {
    expect(await startSessionAction({ kind: "exam" } as never)).toMatchObject({ ok: false });
    createLearningSession.mockRejectedValue(new ApiError("RATE_LIMITED", "Later, please."));
    expect(await startSessionAction({ kind: "practice" })).toEqual({
      ok: false,
      message: "Later, please.",
    });
    createLearningSession.mockRejectedValue(new Error("db down"));
    expect(await startSessionAction({ kind: "practice" })).toEqual({
      ok: false,
      message: "Something went wrong. Please try again.",
    });
  });
});

describe("session transitions", () => {
  it("marks the session live", async () => {
    transitionSession.mockResolvedValue({ status: "active" });
    await expect(markSessionLiveAction(SESSION_ID)).resolves.toEqual({ ok: true });
    expect(transitionSession).toHaveBeenCalledWith(user, SESSION_ID, "active");
  });

  it("completes the session with the server-computed duration", async () => {
    transitionSession.mockResolvedValue({ status: "completed", durationSeconds: 420 });
    await expect(completeSessionAction(SESSION_ID)).resolves.toEqual({
      ok: true,
      data: { durationSeconds: 420 },
    });
    expect(transitionSession).toHaveBeenCalledWith(user, SESSION_ID, "completed");
    expect(refresh).toHaveBeenCalled();
  });

  it("stores valid speech metrics with the completion, and ignores invalid ones", async () => {
    transitionSession.mockResolvedValue({ status: "completed", durationSeconds: 420 });
    const metrics = {
      studentSpeakingMs: 60_000,
      teacherSpeakingMs: 50_000,
      studentTurns: 6,
      wordsSpoken: 90,
      wordsPerMinute: 90,
      longPauseCount: 1,
      longestPauseMs: 4200,
      avgResponseLatencyMs: 1800,
      nudgesGiven: 1,
    };
    await completeSessionAction(SESSION_ID, metrics);
    expect(saveSpeechAnalytics).toHaveBeenCalledWith(user, SESSION_ID, metrics, {
      allowVision: true,
    });

    saveSpeechAnalytics.mockClear();
    await completeSessionAction(SESSION_ID, { ...metrics, wordsSpoken: -1 });
    expect(saveSpeechAnalytics).not.toHaveBeenCalled();
  });

  it("still completes when metrics cannot be saved", async () => {
    transitionSession.mockResolvedValue({ status: "completed", durationSeconds: 60 });
    saveSpeechAnalytics.mockRejectedValueOnce(new Error("db"));
    const result = await completeSessionAction(SESSION_ID, {
      studentSpeakingMs: 0,
      teacherSpeakingMs: 0,
      studentTurns: 0,
      wordsSpoken: 0,
      wordsPerMinute: null,
      longPauseCount: 0,
      longestPauseMs: null,
      avgResponseLatencyMs: null,
      nudgesGiven: 0,
    });
    expect(result).toEqual({ ok: true, data: { durationSeconds: 60 } });
  });

  it("reports invalid transitions", async () => {
    transitionSession.mockRejectedValue(
      new ApiError("INVALID_STATE", "A created session cannot become completed."),
    );
    expect(await completeSessionAction(SESSION_ID)).toEqual({
      ok: false,
      message: "A created session cannot become completed.",
    });
  });
});
