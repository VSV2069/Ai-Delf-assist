import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { FeedbackModelOutput } from "@/ai/evaluation/learning-feedback";
import { resetServerEnvCache } from "@/lib/env/server";

import { createFakeSupabase } from "../../tests/helpers/fake-supabase";

let fake = createFakeSupabase();
let admin = createFakeSupabase();
let storeTranscripts = true;
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: async () => fake.client }));
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: () => admin.client }));
vi.mock("./learner", () => ({
  getPreferences: vi.fn(async () => ({
    store_transcripts: storeTranscripts,
    support_language: "en",
  })),
}));
vi.mock("./profiles", () => ({ getProfile: vi.fn(async () => ({ target_level: "B2" })) }));

const { evaluateSession } = await import("./evaluation");

const user = { id: "user-1", email: "m@example.com" };
const SESSION_ID = "6f9619ff-8b86-4d11-b42d-00c04fc964ff";
const sessionRow = (status = "completed") => ({
  id: SESSION_ID,
  kind: "practice",
  mode: "friendly",
  level: "B1",
  status,
  material_id: null,
  topic: "le week-end",
  started_at: "2026-11-28T10:00:00.000Z",
  ended_at: "2026-11-28T10:10:00.000Z",
  duration_seconds: 600,
});
const allowed = {
  data: [{ allowed: true, remaining: 10, reset_at: new Date(Date.now() + 3600_000).toISOString() }],
  error: null,
};
const learnerText =
  "Dimanche j’ai resté à la maison parce que il pleuvait beaucoup et je regardais un film.";
const storedMessages = [
  { role: "teacher", content: "Et dimanche ?", sequence: 0, low_confidence_spans: null },
  { role: "student", content: learnerText, sequence: 1, low_confidence_spans: [] },
];

const modelOutput: FeedbackModelOutput = {
  summary: "Nice storytelling.",
  dimensions: {
    fluency: { band: "at_level", comment: "Smooth.", evidence: ["je regardais un film"] },
    grammar: { band: "below_level", comment: "Auxiliary.", evidence: ["j'ai resté à la maison"] },
    vocabulary: { band: "at_level", comment: "Fine.", evidence: ["pleuvait beaucoup"] },
    coherence: { band: "at_level", comment: "Connectors.", evidence: ["parce que"] },
    interaction: { band: "insufficient_evidence", comment: "", evidence: [] },
  },
  strengths: ["Connectors"],
  improvements: ["être with rester"],
  corrections: [
    {
      original: "j’ai resté",
      corrected: "je suis resté(e)",
      explanation: "Rester uses être.",
      category: "conjugation",
      ruleKey: "passe_compose.auxiliary_etre",
      severity: 2,
      confidence: 0.95,
    },
  ],
  vocabulary: [],
  nextFocus: { ruleKey: "passe_compose.auxiliary_etre", reason: "Practise être verbs." },
};

function arrange(options: { messages?: unknown[]; existing?: unknown } = {}) {
  fake.queue("learning_sessions", "select", { data: sessionRow(), error: null });
  fake.queue("session_reports", "select", { data: options.existing ?? null, error: null });
  fake.rpcResult("consume_rate_limit", allowed);
  fake.queue("conversations", "select", { data: [{ id: "conv-1" }], error: null });
  fake.queue("conversation_messages", "select", {
    data: options.messages ?? storedMessages,
    error: null,
  });
}

let generate: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fake = createFakeSupabase();
  admin = createFakeSupabase();
  storeTranscripts = true;
  generate = vi.fn(async () => modelOutput);
  vi.stubEnv("OPENAI_API_KEY", "sk-test");
  resetServerEnvCache();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  resetServerEnvCache();
});

const deps = () => ({ generate: () => generate as never });

describe("evaluateSession", () => {
  it("never stores a mistake from a turn without recognition confidence", async () => {
    arrange({
      messages: [
        storedMessages[0],
        { ...storedMessages[1], low_confidence_spans: null }, // no logprobs: unknown
      ],
    });
    await evaluateSession(user, SESSION_ID, {}, deps());
    const request = generate.mock.calls[0]?.[0] as { input: string };
    expect(request.input).toContain(`L1 [unverified]: ${learnerText}`);
    expect(admin.calls.some((call) => call.table === "grammar_errors")).toBe(false);
    // Still quotable as evidence.
    const report = admin.calls.find((call) => call.table === "session_reports");
    expect(report?.payload).toMatchObject({
      metrics: { dimensions: { grammar: { evidence: ["j'ai resté à la maison"] } } },
    });
  });

  it("writes a validated report and the clearly heard mistakes with the secret-key client", async () => {
    arrange();
    await expect(evaluateSession(user, SESSION_ID, {}, deps())).resolves.toEqual({ created: true });

    const request = generate.mock.calls[0]?.[0] as { model: string; input: string };
    expect(request.model).toBe("gpt-5.5");
    expect(request.input).toContain(`L1: ${learnerText}`);

    const report = admin.calls.find((call) => call.table === "session_reports");
    expect(report?.op).toBe("insert");
    expect(report?.payload).toMatchObject({
      session_id: SESSION_ID,
      user_id: "user-1",
      summary: "Nice storytelling.",
      analysis_model: "gpt-5.5",
      engine_version: expect.stringMatching(/^feedback-/),
      metrics: {
        version: 1,
        pronunciation: "not_assessed",
        evidenceStored: true,
        dimensions: { grammar: { band: "below_level", evidence: ["j'ai resté à la maison"] } },
      },
    });
    const errors = admin.calls.find((call) => call.table === "grammar_errors");
    expect(errors?.payload).toEqual([
      expect.objectContaining({
        user_id: "user-1",
        session_id: SESSION_ID,
        rule_key: "passe_compose.auxiliary_etre",
        original_text: "j’ai resté",
      }),
    ]);
    // Learners can't write AI results: nothing went through their client.
    expect(fake.calls.some((call) => call.op === "insert")).toBe(false);
  });

  it("is idempotent", async () => {
    fake.queue("learning_sessions", "select", { data: sessionRow(), error: null });
    fake.queue("session_reports", "select", { data: { id: "r1" }, error: null });
    await expect(evaluateSession(user, SESSION_ID, {}, deps())).resolves.toEqual({
      created: false,
    });
    expect(generate).not.toHaveBeenCalled();
  });

  it("only evaluates completed sessions", async () => {
    fake.queue("learning_sessions", "select", { data: sessionRow("active"), error: null });
    await expect(evaluateSession(user, SESSION_ID, {}, deps())).rejects.toMatchObject({
      code: "INVALID_STATE",
    });
  });

  it("writes an honest empty report without calling the model when there is too little speech", async () => {
    arrange({ messages: [{ role: "student", content: "Oui, merci.", sequence: 0 }] });
    await evaluateSession(user, SESSION_ID, {}, deps());
    expect(generate).not.toHaveBeenCalled();
    const report = admin.calls.find((call) => call.table === "session_reports");
    expect(report?.payload).toMatchObject({ analysis_model: "none" });
  });

  it("with transcripts off, uses the turns sent once and keeps no quotes", async () => {
    storeTranscripts = false;
    arrange({ messages: [] });
    await evaluateSession(
      user,
      SESSION_ID,
      { turns: [{ role: "learner", text: learnerText }] },
      deps(),
    );
    expect(generate).toHaveBeenCalled();
    const report = admin.calls.find((call) => call.table === "session_reports");
    expect(report?.payload).toMatchObject({
      metrics: { evidenceStored: false, dimensions: { grammar: { evidence: [] } } },
    });
  });

  it("ignores client-sent turns when transcripts are on (the stored transcript is the source)", async () => {
    arrange();
    await evaluateSession(
      user,
      SESSION_ID,
      {
        turns: [{ role: "learner", text: "Forged text that was never said in the lesson at all." }],
      },
      deps(),
    );
    const request = generate.mock.calls[0]?.[0] as { input: string };
    expect(request.input).not.toContain("Forged");
  });

  it("reports missing configuration before consuming the budget", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    resetServerEnvCache();
    fake.queue("learning_sessions", "select", { data: sessionRow(), error: null });
    fake.queue("session_reports", "select", { data: null, error: null });
    await expect(evaluateSession(user, SESSION_ID, {}, deps())).rejects.toMatchObject({
      name: "MissingConfigurationError",
    });
    expect(fake.client.rpc).not.toHaveBeenCalled();
  });

  it("maps provider failures and unusable output to user-safe errors", async () => {
    arrange();
    generate.mockResolvedValue(null);
    await expect(evaluateSession(user, SESSION_ID, {}, deps())).rejects.toMatchObject({
      code: "PROVIDER_ERROR",
    });
    arrange();
    generate.mockRejectedValue(new Error("boom"));
    await expect(evaluateSession(user, SESSION_ID, {}, deps())).rejects.toMatchObject({
      code: "PROVIDER_ERROR",
      message: "Your feedback could not be generated. Please try again.",
    });
  });

  it("treats a concurrent duplicate as already done", async () => {
    arrange();
    admin.queue("session_reports", "insert", { data: null, error: { code: "23505" } });
    await expect(evaluateSession(user, SESSION_ID, {}, deps())).resolves.toEqual({
      created: false,
    });
    expect(admin.calls.some((call) => call.table === "grammar_errors")).toBe(false);
  });
});
