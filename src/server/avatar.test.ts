import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getServerEnv, resetServerEnvCache } from "@/lib/env/server";

import { createFakeSupabase } from "../../tests/helpers/fake-supabase";

let fake = createFakeSupabase();
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: async () => fake.client }));

const { mintAvatarSession, preferredAvatar } = await import("./avatar");

const user = { id: "user-1", email: "m@example.com" };
const SESSION_ID = "6f9619ff-8b86-4d11-b42d-00c04fc964ff";
const row = (status: string) => ({
  id: SESSION_ID,
  kind: "practice",
  mode: "friendly",
  level: "B1",
  status,
  material_id: null,
  topic: null,
  started_at: null,
  ended_at: null,
  duration_seconds: null,
});
const allowed = {
  data: [{ allowed: true, remaining: 9, reset_at: new Date(Date.now() + 3600_000).toISOString() }],
  error: null,
};

function stubSimli() {
  vi.stubEnv("AVATAR_PROVIDER", "simli");
  vi.stubEnv("SIMLI_API_KEY", "simli-secret");
  vi.stubEnv("SIMLI_FACE_ID", "face-123");
  resetServerEnvCache();
}

beforeEach(() => {
  fake = createFakeSupabase();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  resetServerEnvCache();
});

describe("preferredAvatar", () => {
  it("uses the built-in 3D teacher unless Simli is fully configured", () => {
    expect(preferredAvatar()).toBe("three_d");
    vi.stubEnv("AVATAR_PROVIDER", "simli");
    resetServerEnvCache();
    expect(preferredAvatar()).toBe("three_d");
    stubSimli();
    expect(preferredAvatar(getServerEnv())).toBe("simli");
    vi.stubEnv("AVATAR_PROVIDER", "tavus");
    resetServerEnvCache();
    expect(preferredAvatar()).toBe("three_d");
  });
});

describe("mintAvatarSession", () => {
  it("makes the SDK's token and ICE calls server-side and returns no key", async () => {
    stubSimli();
    fake.queue("learning_sessions", "select", { data: row("active"), error: null });
    fake.rpcResult("consume_rate_limit", allowed);
    const fetchMock = vi.fn(async (url: string) =>
      url.endsWith("/compose/token")
        ? new Response(JSON.stringify({ session_token: "st_1", warnings: [] }))
        : new Response(
            JSON.stringify([{ urls: ["turn:turn.example:3478"], username: "u", credential: "c" }]),
          ),
    );
    const session = await mintAvatarSession(user, SESSION_ID, fetchMock as unknown as typeof fetch);
    expect(session).toEqual({
      provider: "simli",
      sessionToken: "st_1",
      iceServers: [{ urls: ["turn:turn.example:3478"], username: "u", credential: "c" }],
    });
    expect(JSON.stringify(session)).not.toContain("simli-secret");
    const [tokenUrl, tokenInit] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(tokenUrl).toBe("https://api.simli.ai/compose/token");
    expect(tokenInit.headers).toMatchObject({ "x-simli-api-key": "simli-secret" });
    expect(JSON.parse(String(tokenInit.body))).toMatchObject({
      faceId: "face-123",
      handleSilence: true,
    });
    expect(fetchMock.mock.calls[1]?.[0]).toBe("https://api.simli.ai/compose/ice");
  });

  it("falls back to the SDK's default STUN when ICE fails", async () => {
    stubSimli();
    fake.queue("learning_sessions", "select", { data: row("created"), error: null });
    fake.rpcResult("consume_rate_limit", allowed);
    const fetchMock = vi.fn(async (url: string) =>
      url.endsWith("/compose/token")
        ? new Response(JSON.stringify({ session_token: "st_1" }))
        : new Response("nope", { status: 500 }),
    );
    expect(
      (await mintAvatarSession(user, SESSION_ID, fetchMock as unknown as typeof fetch)).iceServers,
    ).toBeNull();
  });

  it("names missing configuration and maps provider failures", async () => {
    fake.queue("learning_sessions", "select", { data: row("active"), error: null });
    await expect(mintAvatarSession(user, SESSION_ID, vi.fn() as never)).rejects.toMatchObject({
      name: "MissingConfigurationError",
      missing: ["SIMLI_API_KEY", "SIMLI_FACE_ID"],
    });

    stubSimli();
    fake.queue("learning_sessions", "select", { data: row("active"), error: null });
    fake.rpcResult("consume_rate_limit", allowed);
    const unauthorized = vi.fn(async () => new Response("bad key", { status: 401 }));
    await expect(mintAvatarSession(user, SESSION_ID, unauthorized as never)).rejects.toMatchObject({
      code: "NOT_CONFIGURED",
    });

    fake.queue("learning_sessions", "select", { data: row("active"), error: null });
    const offline = vi.fn(async () => {
      throw new TypeError("offline");
    });
    await expect(mintAvatarSession(user, SESSION_ID, offline as never)).rejects.toMatchObject({
      code: "PROVIDER_ERROR",
    });
  });

  it("refuses ended sessions", async () => {
    stubSimli();
    fake.queue("learning_sessions", "select", { data: row("completed"), error: null });
    await expect(mintAvatarSession(user, SESSION_ID, vi.fn() as never)).rejects.toMatchObject({
      code: "INVALID_STATE",
    });
  });
});
