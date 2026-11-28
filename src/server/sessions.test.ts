import { beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeSupabase } from "../../tests/helpers/fake-supabase";

let fake = createFakeSupabase();
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: async () => fake.client }));
vi.mock("./learner", () => ({ getPreferences: vi.fn(async () => ({ teacher_mode: "strict" })) }));

const { createLearningSession, transitionSession } = await import("./sessions");
const { ApiError } = await import("./http");

const user = { id: "user-1", email: "m@example.com" };
const SESSION_ID = "6f9619ff-8b86-4d11-b42d-00c04fc964ff";
const row = (overrides: Record<string, unknown> = {}) => ({
  id: SESSION_ID,
  kind: "lesson",
  mode: "friendly",
  level: "B1",
  status: "active",
  material_id: null,
  topic: null,
  started_at: "2026-11-28T10:00:00.000Z",
  ended_at: null,
  duration_seconds: null,
  ...overrides,
});
const allowed = {
  data: [{ allowed: true, remaining: 29, reset_at: new Date(Date.now() + 3600_000).toISOString() }],
  error: null,
};

beforeEach(() => {
  fake = createFakeSupabase();
});

describe("createLearningSession", () => {
  it("rate-limits first, then inserts with the preferred teacher mode", async () => {
    fake.rpcResult("consume_rate_limit", allowed);
    fake.queue("learning_sessions", "insert", {
      data: row({ status: "created", mode: "strict", started_at: null }),
      error: null,
    });
    const session = await createLearningSession(user, "B1", {
      kind: "practice",
      topic: "le cinéma",
    });
    expect(fake.client.rpc).toHaveBeenCalledWith(
      "consume_rate_limit",
      expect.objectContaining({ p_bucket: "sessions:create" }),
    );
    expect(fake.calls[0]).toMatchObject({ table: "learning_sessions", op: "insert" });
    expect(fake.calls[0]!.payload).toMatchObject({
      user_id: "user-1",
      kind: "practice",
      mode: "strict",
      level: "B1",
      topic: "le cinéma",
    });
    expect(session.status).toBe("created");
  });

  it("always runs placement in examiner mode", async () => {
    fake.rpcResult("consume_rate_limit", allowed);
    fake.queue("learning_sessions", "insert", {
      data: row({ kind: "placement", mode: "examiner" }),
      error: null,
    });
    await createLearningSession(user, "A2", { kind: "placement", mode: "friendly" });
    expect(fake.calls[0]!.payload).toMatchObject({ mode: "examiner" });
  });

  it("refuses unknown or unpublished materials", async () => {
    fake.rpcResult("consume_rate_limit", allowed);
    fake.queue("learning_materials", "select", { data: null, error: null });
    await expect(
      createLearningSession(user, "B1", { kind: "lesson", materialId: SESSION_ID }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(fake.calls.some((call) => call.op === "insert")).toBe(false);
  });

  it("stops when the rate limit is exhausted", async () => {
    fake.rpcResult("consume_rate_limit", {
      data: [
        { allowed: false, remaining: 0, reset_at: new Date(Date.now() + 60_000).toISOString() },
      ],
      error: null,
    });
    const failure = createLearningSession(user, "B1", { kind: "practice" });
    await expect(failure).rejects.toBeInstanceOf(ApiError);
    await expect(failure).rejects.toMatchObject({ code: "RATE_LIMITED" });
    expect(fake.calls).toHaveLength(0);
  });
});

describe("transitionSession", () => {
  it("is idempotent when the session is already in the target state", async () => {
    fake.queue("learning_sessions", "select", { data: row({ status: "completed" }), error: null });
    const session = await transitionSession(user, SESSION_ID, "completed");
    expect(session.status).toBe("completed");
    expect(fake.calls.some((call) => call.op === "update")).toBe(false);
  });

  it("completes with a server-computed duration and an optimistic-concurrency guard", async () => {
    fake.queue("learning_sessions", "select", { data: row(), error: null });
    fake.queue("learning_sessions", "update", {
      data: row({ status: "completed", duration_seconds: 600 }),
      error: null,
    });
    await transitionSession(user, SESSION_ID, "completed", new Date("2026-11-28T10:10:00.000Z"));
    const update = fake.calls.find((call) => call.op === "update")!;
    expect(update.payload).toMatchObject({
      status: "completed",
      duration_seconds: 600,
      ended_at: "2026-11-28T10:10:00.000Z",
    });
    expect(update.filters).toContainEqual(["eq", "status", "active"]);
    expect(update.filters).toContainEqual(["eq", "user_id", "user-1"]);
  });

  it("rejects impossible transitions", async () => {
    fake.queue("learning_sessions", "select", {
      data: row({ status: "created", started_at: null }),
      error: null,
    });
    await expect(transitionSession(user, SESSION_ID, "completed")).rejects.toMatchObject({
      code: "INVALID_STATE",
    });
  });

  it("reports a concurrent change as a conflict", async () => {
    fake.queue("learning_sessions", "select", {
      data: row({ status: "created", started_at: null }),
      error: null,
    });
    fake.queue("learning_sessions", "update", { data: null, error: null });
    await expect(transitionSession(user, SESSION_ID, "active")).rejects.toMatchObject({
      code: "INVALID_STATE",
    });
  });

  it("returns 404 for sessions the learner does not own", async () => {
    fake.queue("learning_sessions", "select", { data: null, error: null });
    await expect(transitionSession(user, SESSION_ID, "active")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
});
