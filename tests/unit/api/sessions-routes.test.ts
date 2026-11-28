import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getSessionUser = vi.fn();
const getProfile = vi.fn();
const createLearningSession = vi.fn();
const transitionSession = vi.fn();
let configured = true;

vi.mock("@/server/auth/session", () => ({ getSessionUser: () => getSessionUser() }));
vi.mock("@/server/profiles", () => ({ getProfile: () => getProfile() }));
vi.mock("@/server/sessions", () => ({
  createLearningSession: (...args: unknown[]) => createLearningSession(...args),
  transitionSession: (...args: unknown[]) => transitionSession(...args),
}));
vi.mock("@/lib/env/public", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/env/public")>()),
  getSupabasePublicConfig: () =>
    configured ? { url: "http://supabase.test", publishableKey: "pk" } : null,
}));

const { POST: createSession } = await import("@/app/api/sessions/route");
const { POST: completeSession } = await import("@/app/api/sessions/[id]/complete/route");
const { ApiError } = await import("@/server/http");

const SESSION_ID = "6f9619ff-8b86-4d11-b42d-00c04fc964ff";
const user = { id: "user-1", email: "m@example.com" };
const onboarded = {
  id: "user-1",
  current_level: "B1",
  target_level: "B2",
  onboarding_completed_at: "2026-11-01T00:00:00Z",
};

function post(
  path: string,
  body: unknown,
  headers: Record<string, string> = { origin: "http://localhost:3000" },
) {
  return new NextRequest(`http://localhost:3000${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const params = (id: string) => ({ params: Promise.resolve({ id }) });

beforeEach(() => {
  configured = true;
  getSessionUser.mockReset().mockResolvedValue(user);
  getProfile.mockReset().mockResolvedValue(onboarded);
  createLearningSession.mockReset();
  transitionSession.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("POST /api/sessions", () => {
  it("creates a session for an onboarded learner", async () => {
    createLearningSession.mockResolvedValue({ id: SESSION_ID, status: "created" });
    const response = await createSession(
      post("/api/sessions", { kind: "practice", topic: "le cinéma" }),
    );
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ session: { id: SESSION_ID, status: "created" } });
    expect(createLearningSession).toHaveBeenCalledWith(user, "B1", {
      kind: "practice",
      topic: "le cinéma",
    });
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("blocks cross-site requests (CSRF)", async () => {
    const missing = await createSession(post("/api/sessions", { kind: "practice" }, {}));
    const foreign = await createSession(
      post("/api/sessions", { kind: "practice" }, { origin: "https://evil.example" }),
    );
    expect(missing.status).toBe(403);
    expect(foreign.status).toBe(403);
    expect(createLearningSession).not.toHaveBeenCalled();
  });

  it("requires a signed-in, onboarded learner", async () => {
    getSessionUser.mockResolvedValueOnce(null);
    const unauthenticated = await createSession(post("/api/sessions", { kind: "practice" }));
    expect(unauthenticated.status).toBe(401);
    expect((await unauthenticated.json()).error.code).toBe("UNAUTHENTICATED");

    getProfile.mockResolvedValueOnce({ ...onboarded, onboarding_completed_at: null });
    const notOnboarded = await createSession(post("/api/sessions", { kind: "practice" }));
    expect(notOnboarded.status).toBe(403);
    expect((await notOnboarded.json()).error.code).toBe("ONBOARDING_REQUIRED");
  });

  it("validates the body", async () => {
    const invalidJson = await createSession(post("/api/sessions", "{not json"));
    expect(invalidJson.status).toBe(400);
    const invalid = await createSession(post("/api/sessions", { kind: "exam" }));
    expect(invalid.status).toBe(400);
    expect((await invalid.json()).error.details.fieldErrors.kind).toBeDefined();
  });

  it("passes rate limiting through with Retry-After", async () => {
    createLearningSession.mockRejectedValue(
      new ApiError("RATE_LIMITED", "Limit reached", { headers: { "retry-after": "120" } }),
    );
    const response = await createSession(post("/api/sessions", { kind: "practice" }));
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("120");
  });

  it("hides unexpected errors behind a generic message", async () => {
    createLearningSession.mockRejectedValue(
      Object.assign(new Error("relation secret_table does not exist"), { code: "42P01" }),
    );
    const response = await createSession(post("/api/sessions", { kind: "practice" }));
    expect(response.status).toBe(500);
    const body = await response.json();
    expect(body.error.code).toBe("INTERNAL");
    expect(JSON.stringify(body)).not.toContain("secret_table");
  });

  it("reports a missing Supabase configuration honestly", async () => {
    configured = false;
    const response = await createSession(post("/api/sessions", { kind: "practice" }));
    expect(response.status).toBe(503);
    expect((await response.json()).error.code).toBe("NOT_CONFIGURED");
  });
});

describe("POST /api/sessions/:id/complete", () => {
  it("completes the learner's session", async () => {
    transitionSession.mockResolvedValue({ id: SESSION_ID, status: "completed" });
    const response = await completeSession(
      post(`/api/sessions/${SESSION_ID}/complete`, {}),
      params(SESSION_ID),
    );
    expect(response.status).toBe(200);
    expect(transitionSession).toHaveBeenCalledWith(user, SESSION_ID, "completed");
  });

  it("returns 404 for malformed ids and 409 for invalid transitions", async () => {
    const malformed = await completeSession(
      post("/api/sessions/nope/complete", {}),
      params("nope"),
    );
    expect(malformed.status).toBe(404);
    transitionSession.mockRejectedValue(
      new ApiError("INVALID_STATE", "A created session cannot become completed."),
    );
    const conflict = await completeSession(
      post(`/api/sessions/${SESSION_ID}/complete`, {}),
      params(SESSION_ID),
    );
    expect(conflict.status).toBe(409);
  });
});
