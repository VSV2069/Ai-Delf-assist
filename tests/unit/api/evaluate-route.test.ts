import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getSessionUser = vi.fn();
const evaluateSession = vi.fn();
vi.mock("@/server/auth/session", () => ({ getSessionUser: () => getSessionUser() }));
vi.mock("@/server/evaluation", () => ({
  evaluateSession: (...args: unknown[]) => evaluateSession(...args),
}));
vi.mock("@/lib/env/public", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/env/public")>()),
  getSupabasePublicConfig: () => ({ url: "http://supabase.test", publishableKey: "pk" }),
}));

const { POST } = await import("@/app/api/sessions/[id]/evaluate/route");
const { MissingConfigurationError } = await import("@/lib/env/server");

const SESSION_ID = "6f9619ff-8b86-4d11-b42d-00c04fc964ff";
const user = { id: "user-1", email: "m@example.com" };
const params = (id: string) => ({ params: Promise.resolve({ id }) });
const post = (body: unknown, origin = "http://localhost:3000") =>
  new NextRequest(`http://localhost:3000/api/sessions/${SESSION_ID}/evaluate`, {
    method: "POST",
    headers: { "content-type": "application/json", origin },
    body: JSON.stringify(body),
  });

beforeEach(() => {
  getSessionUser.mockReset().mockResolvedValue(user);
  evaluateSession.mockReset().mockResolvedValue({ created: true });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("POST /api/sessions/:id/evaluate", () => {
  it("creates the report (201) or confirms it exists (200)", async () => {
    expect((await POST(post({}), params(SESSION_ID))).status).toBe(201);
    evaluateSession.mockResolvedValue({ created: false });
    const again = await POST(post({}), params(SESSION_ID));
    expect(again.status).toBe(200);
    expect(await again.json()).toEqual({ report: { ready: true, created: false } });
  });

  it("validates transient turns", async () => {
    const response = await POST(
      post({ turns: [{ role: "system", text: "x" }] }),
      params(SESSION_ID),
    );
    expect(response.status).toBe(400);
    expect(evaluateSession).not.toHaveBeenCalled();
  });

  it("refuses cross-site and anonymous requests", async () => {
    expect((await POST(post({}, "https://evil.example"), params(SESSION_ID))).status).toBe(403);
    getSessionUser.mockResolvedValue(null);
    expect((await POST(post({}), params(SESSION_ID))).status).toBe(401);
  });

  it("names the missing secret key", async () => {
    evaluateSession.mockRejectedValue(
      new MissingConfigurationError("Supabase admin", ["SUPABASE_SECRET_KEY"]),
    );
    const response = await POST(post({}), params(SESSION_ID));
    expect(response.status).toBe(503);
    expect((await response.json()).error.details).toEqual({ missing: ["SUPABASE_SECRET_KEY"] });
  });
});
