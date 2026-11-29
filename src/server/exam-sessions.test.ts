import { beforeEach, describe, expect, it, vi } from "vitest";

import { getScenarios } from "@/exams";
import { candidateMaterial } from "@/exams/candidate";

import { createFakeSupabase } from "../../tests/helpers/fake-supabase";

let fake = createFakeSupabase();
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: async () => fake.client }));
vi.mock("./learner", () => ({
  getPreferences: vi.fn(async () => ({ pause_nudge_seconds: 8, pause_help_seconds: 20 })),
}));
vi.mock("./profiles", () => ({ getProfile: vi.fn(async () => ({ display_name: "Sami Haddad" })) }));

const { buildExamSessionPlan, finishExamSession, loadExamRun, startExamSession } =
  await import("./exam-sessions");

const user = { id: "user-1", email: "s@example.com" };
const SESSION_ID = "6f9619ff-8b86-4d11-b42d-00c04fc964ff";
const allowed = {
  data: [{ allowed: true, remaining: 9, reset_at: new Date(Date.now() + 3600_000).toISOString() }],
  error: null,
};
const sessionRow = (overrides: Record<string, unknown> = {}) => ({
  id: SESSION_ID,
  kind: "exam",
  mode: "examiner",
  level: "B1",
  status: "active",
  material_id: null,
  topic: null,
  started_at: "2026-11-29T10:00:00.000Z",
  ended_at: null,
  duration_seconds: null,
  ...overrides,
});
const attemptRow = (overrides: Record<string, unknown> = {}) => ({
  id: "attempt-1",
  exam_code: "delf_b1",
  scenario_key: "b1-weekend-reseaux",
  status: "in_progress",
  definition_version: "2026.11.1",
  ...overrides,
});

beforeEach(() => {
  fake = createFakeSupabase();
});

describe("startExamSession", () => {
  it("creates an examiner session and an attempt with the least-used scenario", async () => {
    fake.rpcResult("consume_rate_limit", allowed);
    fake.queue("exam_attempts", "select", {
      data: [{ scenario_key: "b1-colocation-teletravail" }],
      error: null,
    });
    fake.queue("learning_sessions", "insert", { data: { id: SESSION_ID }, error: null });
    await expect(startExamSession(user, "delf_b1")).resolves.toEqual({ sessionId: SESSION_ID });
    const session = fake.calls.find(
      (call) => call.table === "learning_sessions" && call.op === "insert",
    );
    expect(session?.payload).toEqual({
      user_id: "user-1",
      kind: "exam",
      mode: "examiner",
      level: "B1",
    });
    const attempt = fake.calls.find(
      (call) => call.table === "exam_attempts" && call.op === "insert",
    );
    expect(attempt?.payload).toEqual({
      user_id: "user-1",
      session_id: SESSION_ID,
      exam_code: "delf_b1",
      level: "B1",
      definition_version: "2026.11.1",
      scenario_key: "b1-weekend-reseaux",
    });
  });

  it("opens every level", async () => {
    const { RUNNABLE_EXAMS } = await import("./exam-sessions");
    expect([...RUNNABLE_EXAMS].sort()).toEqual([
      "dalf_c1",
      "dalf_c2",
      "delf_a1",
      "delf_a2",
      "delf_b1",
      "delf_b2",
    ]);
  });

  it("removes the session if the attempt cannot be created", async () => {
    fake.rpcResult("consume_rate_limit", allowed);
    fake.queue("exam_attempts", "select", { data: [], error: null });
    fake.queue("learning_sessions", "insert", { data: { id: SESSION_ID }, error: null });
    fake.queue("exam_attempts", "insert", { data: null, error: { code: "23505" } });
    await expect(startExamSession(user, "delf_b1")).rejects.toMatchObject({ code: "23505" });
    expect(
      fake.calls.some((call) => call.table === "learning_sessions" && call.op === "delete"),
    ).toBe(true);
  });
});

describe("exam realtime plan", () => {
  it("uses the attempt's scenario and the candidate's first name", async () => {
    fake.queue("exam_attempts", "select", { data: attemptRow(), error: null });
    const plan = await buildExamSessionPlan(user, {
      id: SESSION_ID,
      kind: "exam",
      mode: "examiner",
      level: "B1",
      status: "created",
      materialId: null,
      topic: null,
      focusRuleKey: null,
      startedAt: null,
      endedAt: null,
      durationSeconds: null,
    });
    expect(plan.instructions).toContain("Les réseaux sociaux nous rapprochent-ils ?");
    expect(plan.instructions).toContain("« Sami »");
    expect(plan.engineVersion).toMatch(/^exam-/);
  });
});

describe("candidate material", () => {
  it("never exposes the examiner's questions, hidden role or stance", () => {
    const scenario = getScenarios("delf_b1")[0]!;
    expect(candidateMaterial(scenario.stages.entretien_dirige)).toBeNull();
    const rolePlay = candidateMaterial(scenario.stages.exercice_interaction);
    expect(JSON.stringify(rolePlay)).not.toContain("really wants the dog");
    const b2 = getScenarios("delf_b2")[0]!;
    expect(JSON.stringify(candidateMaterial(b2.stages.monologue_suivi))).not.toContain("opposite");
  });

  it("loads the run with candidate material only", async () => {
    fake.queue("learning_sessions", "select", {
      data: sessionRow({ status: "created" }),
      error: null,
    });
    fake.queue("exam_attempts", "select", { data: attemptRow(), error: null });
    const data = await loadExamRun(user, SESSION_ID, true);
    expect(data).toMatchObject({
      code: "delf_b1",
      attemptStatus: "in_progress",
      scenarioTitle: expect.any(String),
    });
    expect(data?.materials.entretien_dirige).toBeNull();
    expect(data?.materials.point_de_vue).toMatchObject({ type: "document" });
  });

  it("returns null for non-exam sessions and malformed ids", async () => {
    expect(await loadExamRun(user, "x", true)).toBeNull();
    fake.queue("learning_sessions", "select", {
      data: sessionRow({ kind: "practice" }),
      error: null,
    });
    expect(await loadExamRun(user, SESSION_ID, true)).toBeNull();
  });
});

describe("finishExamSession", () => {
  const timings = [
    {
      stageKey: "entretien_dirige",
      startedAt: "2026-11-29T10:00:00.000Z",
      endedAt: "2026-11-29T10:02:30.000Z",
    },
    { stageKey: "unknown_stage", startedAt: "2026-11-29T10:02:30.000Z", endedAt: null },
  ];

  it("completes the session and attempt with the known stage timings", async () => {
    fake.queue("exam_attempts", "select", { data: attemptRow(), error: null });
    fake.queue(
      "learning_sessions",
      "select",
      { data: sessionRow(), error: null },
      { data: sessionRow(), error: null },
    );
    fake.queue("learning_sessions", "update", {
      data: sessionRow({ status: "completed" }),
      error: null,
    });
    await finishExamSession(user, SESSION_ID, "completed", timings);
    const update = fake.calls.find(
      (call) => call.table === "exam_attempts" && call.op === "update",
    );
    expect(update?.payload).toMatchObject({
      status: "completed",
      completed_at: expect.any(String),
      stage_timings: [timings[0]],
      current_stage_key: "entretien_dirige",
    });
  });

  it("a never-started exam can only be abandoned", async () => {
    fake.queue("exam_attempts", "select", { data: attemptRow(), error: null });
    fake.queue(
      "learning_sessions",
      "select",
      { data: sessionRow({ status: "created", started_at: null }), error: null },
      { data: sessionRow({ status: "created", started_at: null }), error: null },
    );
    fake.queue("learning_sessions", "update", {
      data: sessionRow({ status: "abandoned" }),
      error: null,
    });
    await finishExamSession(user, SESSION_ID, "completed", []);
    const update = fake.calls.find(
      (call) => call.table === "exam_attempts" && call.op === "update",
    );
    expect(update?.payload).toMatchObject({ status: "abandoned", completed_at: null });
  });

  it("rejects malformed timings", async () => {
    fake.queue("exam_attempts", "select", { data: attemptRow(), error: null });
    await expect(
      finishExamSession(user, SESSION_ID, "completed", [
        { stageKey: "x", startedAt: "nope", endedAt: null },
      ]),
    ).rejects.toThrow();
  });
});
