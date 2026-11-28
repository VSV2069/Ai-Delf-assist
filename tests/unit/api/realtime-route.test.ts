import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getSessionUser = vi.fn();
const mintRealtimeCredentials = vi.fn();

vi.mock("@/server/auth/session", () => ({ getSessionUser: () => getSessionUser() }));
vi.mock("@/server/realtime", () => ({
  mintRealtimeCredentials: (...args: unknown[]) => mintRealtimeCredentials(...args),
}));
vi.mock("@/lib/env/public", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/env/public")>()),
  getSupabasePublicConfig: () => ({ url: "http://supabase.test", publishableKey: "pk" }),
}));

const { POST } = await import("@/app/api/realtime/client-secret/route");
const { ApiError } = await import("@/server/http");
const { MissingConfigurationError } = await import("@/lib/env/server");

const SESSION_ID = "6f9619ff-8b86-4d11-b42d-00c04fc964ff";
const user = { id: "user-1", email: "m@example.com" };

function post(
  body: unknown,
  headers: Record<string, string> = { origin: "http://localhost:3000" },
) {
  return new NextRequest("http://localhost:3000/api/realtime/client-secret", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  getSessionUser.mockReset().mockResolvedValue(user);
  mintRealtimeCredentials.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("POST /api/realtime/client-secret", () => {
  it("returns the ephemeral credentials, uncached", async () => {
    const credentials = { clientSecret: "ek_1", expiresAt: "2026-11-28T10:02:00.000Z" };
    mintRealtimeCredentials.mockResolvedValue(credentials);
    const response = await POST(post({ sessionId: SESSION_ID }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ credentials });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(mintRealtimeCredentials).toHaveBeenCalledWith(user, SESSION_ID);
  });

  it("blocks cross-site requests", async () => {
    const response = await POST(
      post({ sessionId: SESSION_ID }, { origin: "https://evil.example" }),
    );
    expect(response.status).toBe(403);
    expect(mintRealtimeCredentials).not.toHaveBeenCalled();
  });

  it("requires a signed-in user", async () => {
    getSessionUser.mockResolvedValue(null);
    const response = await POST(post({ sessionId: SESSION_ID }));
    expect(response.status).toBe(401);
    expect(mintRealtimeCredentials).not.toHaveBeenCalled();
  });

  it("validates the session id", async () => {
    const response = await POST(post({ sessionId: "not-a-uuid" }));
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("INVALID_REQUEST");
  });

  it("names the missing env var when OpenAI is not configured", async () => {
    mintRealtimeCredentials.mockRejectedValue(
      new MissingConfigurationError("OpenAI", ["OPENAI_API_KEY"]),
    );
    const response = await POST(post({ sessionId: SESSION_ID }));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      error: {
        code: "NOT_CONFIGURED",
        message: "This feature is not configured on this deployment yet.",
        details: { missing: ["OPENAI_API_KEY"] },
      },
    });
  });

  it("passes rate limits through with Retry-After", async () => {
    mintRealtimeCredentials.mockRejectedValue(
      new ApiError("RATE_LIMITED", "Later.", { headers: { "retry-after": "30" } }),
    );
    const response = await POST(post({ sessionId: SESSION_ID }));
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("30");
  });
});
