import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { resetServerEnvCache } from "@/lib/env/server";

import { createFakeSupabase } from "../../tests/helpers/fake-supabase";

let fake = createFakeSupabase();
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: async () => fake.client }));
vi.mock("./learner", () => ({
  getPreferences: vi.fn(async () => ({ support_language: "en" })),
}));

const { analyzeTurn } = await import("./turn-analysis");

const user = { id: "user-1", email: "m@example.com" };
const SESSION_ID = "6f9619ff-8b86-4d11-b42d-00c04fc964ff";
/** Synthetic learner sentence. */
const text = "Hier soir j’ai resté à la maison avec ma sœur.";
const sessionRow = (overrides: Record<string, unknown> = {}) => ({
  id: SESSION_ID,
  kind: "practice",
  mode: "friendly",
  level: "A2",
  status: "active",
  material_id: null,
  topic: null,
  started_at: "2026-11-29T10:00:00.000Z",
  ended_at: null,
  duration_seconds: null,
  ...overrides,
});
const allowed = {
  data: [
    { allowed: true, remaining: 100, reset_at: new Date(Date.now() + 3600_000).toISOString() },
  ],
  error: null,
};

let analyze: ReturnType<typeof vi.fn>;
const deps = () => ({ analyze: () => analyze as never });

beforeEach(() => {
  fake = createFakeSupabase();
  fake.rpcResult("consume_rate_limit", allowed);
  analyze = vi.fn(async () => ({
    issues: [
      {
        original: "j’ai resté",
        corrected: "je suis resté(e)",
        explanation: "Rester takes être.",
        category: "conjugation",
        ruleKey: "passe_compose.auxiliary_etre",
        severity: 2,
        confidence: 0.9,
      },
    ],
  }));
  vi.stubEnv("OPENAI_API_KEY", "sk-test");
  resetServerEnvCache();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  resetServerEnvCache();
});

describe("analyzeTurn", () => {
  it("returns validated live notes and stores nothing", async () => {
    fake.queue("learning_sessions", "select", { data: sessionRow(), error: null });
    const notes = await analyzeTurn(
      user,
      SESSION_ID,
      { text, lowConfidenceSpans: [], previousTeacherText: "Et hier ?" },
      deps(),
    );
    expect(notes).toEqual([expect.objectContaining({ original: "j’ai resté" })]);
    const request = analyze.mock.calls[0]?.[0] as { model: string; input: string };
    expect(request.model).toBe("gpt-5.5");
    expect(request.input).toContain("Teacher: Et hier ?");
    expect(fake.client.rpc).toHaveBeenCalledWith("consume_rate_limit", expect.anything());
    expect(fake.calls.some((call) => call.op === "insert")).toBe(false);
  });

  it("never corrects during exams", async () => {
    fake.queue("learning_sessions", "select", {
      data: sessionRow({ kind: "exam", mode: "examiner" }),
      error: null,
    });
    await expect(
      analyzeTurn(user, SESSION_ID, { text, lowConfidenceSpans: [] }, deps()),
    ).rejects.toMatchObject({ code: "INVALID_STATE" });
    expect(analyze).not.toHaveBeenCalled();
  });

  it("only analyses running lessons", async () => {
    fake.queue("learning_sessions", "select", {
      data: sessionRow({ status: "completed" }),
      error: null,
    });
    await expect(
      analyzeTurn(user, SESSION_ID, { text, lowConfidenceSpans: [] }, deps()),
    ).rejects.toMatchObject({ code: "INVALID_STATE" });
  });

  it("skips short turns without spending budget", async () => {
    fake.queue("learning_sessions", "select", { data: sessionRow(), error: null });
    expect(
      await analyzeTurn(user, SESSION_ID, { text: "Oui, merci.", lowConfidenceSpans: [] }, deps()),
    ).toEqual([]);
    expect(fake.client.rpc).not.toHaveBeenCalled();
  });

  it("drops notes about unclear words", async () => {
    fake.queue("learning_sessions", "select", { data: sessionRow(), error: null });
    const start = text.indexOf("j’ai resté");
    expect(
      await analyzeTurn(
        user,
        SESSION_ID,
        { text, lowConfidenceSpans: [{ start, end: start + 10 }] },
        deps(),
      ),
    ).toEqual([]);
  });
});
