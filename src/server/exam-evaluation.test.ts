import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ExamEvaluationModelOutput, StoredCriterion } from "@/ai/exam/evaluation";
import { getScenarios } from "@/exams";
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
vi.mock("./profiles", () => ({ getProfile: vi.fn(async () => ({ target_level: "B1" })) }));

const { evaluateSession } = await import("./evaluation");

/** Synthetic exam transcript written for these tests. */
const user = { id: "user-1", email: "m@example.com" };
const SESSION_ID = "6f9619ff-8b86-4d11-b42d-00c04fc964ff";
const scenario = getScenarios("delf_b1")[0]!;
const sessionRow = (status = "completed") => ({
  id: SESSION_ID,
  kind: "exam",
  mode: "examiner",
  level: "B1",
  status,
  material_id: null,
  topic: null,
  started_at: "2026-11-29T10:00:00.000Z",
  ended_at: "2026-11-29T10:15:00.000Z",
  duration_seconds: 900,
});
const timings = [
  {
    stageKey: "entretien_dirige",
    startedAt: "2026-11-29T10:00:00.000Z",
    endedAt: "2026-11-29T10:03:00.000Z",
    fromSequence: 0,
  },
  {
    stageKey: "exercice_interaction",
    startedAt: "2026-11-29T10:03:00.000Z",
    endedAt: "2026-11-29T10:07:00.000Z",
    fromSequence: 2,
  },
  {
    stageKey: "point_de_vue",
    startedAt: "2026-11-29T10:07:00.000Z",
    endedAt: "2026-11-29T10:12:00.000Z",
    fromSequence: 4,
  },
];
const attemptRow = (status = "completed") => ({
  id: "attempt-1",
  exam_code: "delf_b1",
  scenario_key: scenario.key,
  status,
  stage_timings: timings,
});
const T1 =
  "Je m'appelle Léa, j'habite à Lyon depuis trois ans et je travaille dans une librairie du centre.";
const T2 =
  "Je comprends ton idée mais je préfère partir en train parce que c'est moins cher et plus écologique.";
const T3 =
  "À mon avis, le télétravail est une bonne chose parce que les gens perdent moins de temps le matin.";
const messages = [
  { role: "teacher", content: "Présentez-vous.", sequence: 0, low_confidence_spans: null },
  { role: "student", content: T1, sequence: 1, low_confidence_spans: [] },
  { role: "teacher", content: "Moi, je veux la voiture.", sequence: 2, low_confidence_spans: null },
  { role: "student", content: T2, sequence: 3, low_confidence_spans: [] },
  { role: "teacher", content: "Je vous écoute.", sequence: 4, low_confidence_spans: null },
  { role: "student", content: T3, sequence: 5, low_confidence_spans: [] },
];
const allowed = {
  data: [{ allowed: true, remaining: 10, reset_at: new Date(Date.now() + 3600_000).toISOString() }],
  error: null,
};

const modelOutput: ExamEvaluationModelOutput = {
  criteria: [
    {
      key: "tache_entretien",
      levelIndex: 2,
      justification: "Clear.",
      evidence: ["j'habite à Lyon depuis trois ans"],
    },
    // Evidence from task 1 offered for task 2: rejected.
    {
      key: "tache_interaction",
      levelIndex: 3,
      justification: "Strong.",
      evidence: ["je travaille dans une librairie"],
    },
    {
      key: "tache_point_de_vue",
      levelIndex: 2,
      justification: "Gives reasons.",
      evidence: ["le télétravail est une bonne chose"],
    },
    { key: "lexique", levelIndex: 2, justification: "Adequate.", evidence: ["plus écologique"] },
    {
      key: "morphosyntaxe",
      levelIndex: 2,
      justification: "Accurate.",
      evidence: ["je préfère partir en train"],
    },
    { key: "phonologie", levelIndex: 3, justification: "Nice accent.", evidence: ["Léa"] },
  ],
  strengths: ["Justifies choices."],
  weaknesses: ["Short answers."],
  recommendations: ["Practise developing each idea with an example."],
};

function arrange(options: { attempt?: unknown; existing?: unknown; messages?: unknown[] } = {}) {
  fake.queue("learning_sessions", "select", { data: sessionRow(), error: null });
  fake.queue("exam_attempts", "select", { data: options.attempt ?? attemptRow(), error: null });
  fake.queue("exam_evaluations", "select", { data: options.existing ?? null, error: null });
  fake.rpcResult("consume_rate_limit", allowed);
  fake.queue("conversations", "select", { data: [{ id: "conv-1" }], error: null });
  fake.queue("conversation_messages", "select", {
    data: options.messages ?? messages,
    error: null,
  });
}

let generateExam: ReturnType<typeof vi.fn>;
const deps = () => ({ generateExam: () => generateExam as never });

beforeEach(() => {
  fake = createFakeSupabase();
  admin = createFakeSupabase();
  storeTranscripts = true;
  generateExam = vi.fn(async () => modelOutput);
  vi.stubEnv("OPENAI_API_KEY", "sk-test");
  resetServerEnvCache();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  resetServerEnvCache();
});

describe("evaluateSession for exam simulations", () => {
  it("rates the attempt against its rubric and writes it with the secret-key client", async () => {
    arrange();
    await expect(evaluateSession(user, SESSION_ID, {}, deps())).resolves.toEqual({ created: true });

    const request = generateExam.mock.calls[0]?.[0] as { model: string; input: string };
    expect(request.model).toBe("gpt-5.5");
    expect(request.input).toContain("[Task 2 — Interaction]");
    expect(request.input).toContain(`Candidate: ${T2}`);

    const row = admin.calls.find((call) => call.table === "exam_evaluations");
    expect(row?.op).toBe("insert");
    const payload = row?.payload as { criteria: StoredCriterion[] } & Record<string, unknown>;
    expect(payload).toMatchObject({
      attempt_id: "attempt-1",
      user_id: "user-1",
      rubric_version: expect.stringMatching(/^2026\.11\.1\/exam-eval-/),
      // Pronunciation is never rated from text, so there is no full total.
      total_score: null,
      max_score: 25,
      analysis_model: "gpt-5.5",
    });
    const status = Object.fromEntries(payload.criteria.map((c) => [c.key, c.status]));
    expect(status).toEqual({
      tache_entretien: "rated",
      tache_interaction: "insufficient_evidence",
      tache_point_de_vue: "rated",
      lexique: "rated",
      morphosyntaxe: "rated",
      phonologie: "not_assessable",
    });
    expect(payload.criteria.find((c) => c.key === "lexique")?.points).toBe(3);
    expect(fake.calls.some((call) => call.op === "insert")).toBe(false);
  });

  it("is idempotent", async () => {
    arrange({ existing: { id: "eval-1" } });
    await expect(evaluateSession(user, SESSION_ID, {}, deps())).resolves.toEqual({
      created: false,
    });
    expect(generateExam).not.toHaveBeenCalled();
  });

  it("refuses attempts that ended early", async () => {
    arrange({ attempt: attemptRow("abandoned") });
    await expect(evaluateSession(user, SESSION_ID, {}, deps())).rejects.toMatchObject({
      code: "INVALID_STATE",
    });
    expect(admin.calls).toEqual([]);
  });

  it("uses turns sent once with the request when transcripts are off, by their position", async () => {
    storeTranscripts = false;
    arrange({ messages: [] });
    await evaluateSession(
      user,
      SESSION_ID,
      {
        turns: [
          { role: "learner", text: T1, sequence: 1 },
          { role: "learner", text: T2, sequence: 3 },
          { role: "learner", text: T3, sequence: 5 },
        ],
      },
      deps(),
    );
    const request = generateExam.mock.calls[0]?.[0] as { input: string };
    expect(request.input).toContain("[Task 3 — Expressing a point of view]");
    const payload = admin.calls.find((call) => call.table === "exam_evaluations")?.payload as {
      criteria: StoredCriterion[];
    };
    // Quotes were checked but not kept.
    expect(payload.criteria.every((criterion) => criterion.evidence.length === 0)).toBe(true);
    expect(payload.criteria.some((criterion) => criterion.status === "rated")).toBe(true);
  });

  it("writes an unrated evaluation without calling the model when there is too little speech", async () => {
    arrange({ messages: messages.slice(0, 2) });
    await evaluateSession(user, SESSION_ID, {}, deps());
    expect(generateExam).not.toHaveBeenCalled();
    const payload = admin.calls.find((call) => call.table === "exam_evaluations")?.payload as {
      criteria: StoredCriterion[];
      analysis_model: string;
    };
    expect(payload.analysis_model).toBe("none");
    expect(payload.criteria.every((criterion) => criterion.status !== "rated")).toBe(true);
  });

  it("reports provider failures without writing anything", async () => {
    arrange();
    generateExam.mockResolvedValue(null);
    await expect(evaluateSession(user, SESSION_ID, {}, deps())).rejects.toMatchObject({
      code: "PROVIDER_ERROR",
    });
    expect(admin.calls).toEqual([]);
  });

  it("rates with Gemini when it is the configured provider, through the same validation", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    vi.stubEnv("GEMINI_API_KEY", "gemini-test");
    resetServerEnvCache();
    arrange();
    const gemini = vi.fn(async () => modelOutput);
    await expect(
      evaluateSession(user, SESSION_ID, {}, { generateExamGemini: () => gemini as never }),
    ).resolves.toEqual({ created: true });
    expect(generateExam).not.toHaveBeenCalled();
    expect((gemini.mock.calls[0] as unknown as [{ model: string }])[0].model).toBe(
      "gemini-3.8-flash",
    );
    const payload = admin.calls.find((call) => call.table === "exam_evaluations")?.payload as {
      analysis_model: string;
      total_score: number | null;
      criteria: StoredCriterion[];
    };
    expect(payload.analysis_model).toBe("gemini-3.8-flash");
    // Same validator: pronunciation is still never rated from text.
    expect(payload.total_score).toBeNull();
    expect(payload.criteria.find((c) => c.key === "phonologie")?.status).toBe("not_assessable");
  });

  it("names the missing variable before spending the rate-limit budget", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    resetServerEnvCache();
    arrange();
    await expect(evaluateSession(user, SESSION_ID, {}, deps())).rejects.toMatchObject({
      name: "MissingConfigurationError",
    });
    expect(fake.client.rpc).not.toHaveBeenCalled();
  });
});
