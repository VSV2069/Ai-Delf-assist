import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getSessionUser = vi.fn();
const mintAvatarSession = vi.fn();
vi.mock("@/server/auth/session", () => ({ getSessionUser: () => getSessionUser() }));
vi.mock("@/server/avatar", () => ({
  mintAvatarSession: (...args: unknown[]) => mintAvatarSession(...args),
}));
vi.mock("@/lib/env/public", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/env/public")>()),
  getSupabasePublicConfig: () => ({ url: "http://supabase.test", publishableKey: "pk" }),
}));

const { POST } = await import("@/app/api/avatar/session/route");
const { MissingConfigurationError } = await import("@/lib/env/server");

const SESSION_ID = "6f9619ff-8b86-4d11-b42d-00c04fc964ff";
const post = (body: unknown, origin = "http://localhost:3000") =>
  new NextRequest("http://localhost:3000/api/avatar/session", {
    method: "POST",
    headers: { "content-type": "application/json", origin },
    body: JSON.stringify(body),
  });

beforeEach(() => {
  getSessionUser.mockReset().mockResolvedValue({ id: "user-1", email: "m@example.com" });
  mintAvatarSession
    .mockReset()
    .mockResolvedValue({ provider: "simli", sessionToken: "st", iceServers: null });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("POST /api/avatar/session", () => {
  it("returns the short-lived avatar session", async () => {
    const response = await POST(post({ sessionId: SESSION_ID }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      avatar: { provider: "simli", sessionToken: "st", iceServers: null },
    });
  });

  it("guards origin, auth and input", async () => {
    expect((await POST(post({ sessionId: SESSION_ID }, "https://evil.example"))).status).toBe(403);
    expect((await POST(post({ sessionId: "x" }))).status).toBe(400);
    getSessionUser.mockResolvedValue(null);
    expect((await POST(post({ sessionId: SESSION_ID }))).status).toBe(401);
  });

  it("names missing Simli configuration", async () => {
    mintAvatarSession.mockRejectedValue(
      new MissingConfigurationError("Simli avatar", ["SIMLI_API_KEY", "SIMLI_FACE_ID"]),
    );
    const response = await POST(post({ sessionId: SESSION_ID }));
    expect(response.status).toBe(503);
    expect((await response.json()).error.details.missing).toEqual([
      "SIMLI_API_KEY",
      "SIMLI_FACE_ID",
    ]);
  });
});
