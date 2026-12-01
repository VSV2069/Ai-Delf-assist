import { describe, expect, it, vi } from "vitest";

import { CredentialsError, fetchRealtimeCredentials } from "./credentials";

const credentials = {
  clientSecret: "ek_1",
  expiresAt: "2026-11-28T10:02:00.000Z",
  model: "gpt-realtime-2.1",
  engineVersion: "conv-2026.11.1",
  plan: { speechSpeed: 0.95, pauses: { nudgeSeconds: 8, helpSeconds: 20 } },
};

const respond = (status: number, body: unknown) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status }));

describe("fetchRealtimeCredentials", () => {
  it("posts the session id to our API and validates the response", async () => {
    const fetchMock = respond(200, { credentials });
    // Servers from before the Gemini provider send no provider: OpenAI.
    await expect(fetchRealtimeCredentials("s-1", { fetch: fetchMock })).resolves.toEqual({
      provider: "openai",
      ...credentials,
    });
    expect(fetchMock).toHaveBeenCalledWith("/api/realtime/client-secret", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sessionId: "s-1" }),
      signal: undefined,
    });
  });

  it("passes the Gemini provider and API version through", async () => {
    const gemini = {
      ...credentials,
      provider: "gemini",
      clientSecret: "auth_tokens/abc",
      apiVersion: "v1beta",
      model: "gemini-3.8-live",
    };
    await expect(
      fetchRealtimeCredentials("s-1", { fetch: respond(200, { credentials: gemini }) }),
    ).resolves.toEqual(gemini);
  });

  it("surfaces the server's user-safe error envelope", async () => {
    const fetchMock = respond(503, {
      error: {
        code: "NOT_CONFIGURED",
        message: "This feature is not configured on this deployment yet.",
        details: { missing: ["OPENAI_API_KEY"] },
      },
    });
    const error = await fetchRealtimeCredentials("s-1", { fetch: fetchMock }).catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(CredentialsError);
    expect(error).toMatchObject({
      code: "NOT_CONFIGURED",
      status: 503,
      details: { missing: ["OPENAI_API_KEY"] },
    });
  });

  it("handles malformed responses and network failures", async () => {
    await expect(
      fetchRealtimeCredentials("s-1", { fetch: respond(200, { credentials: { nope: 1 } }) }),
    ).rejects.toMatchObject({ code: "INTERNAL" });
    await expect(
      fetchRealtimeCredentials("s-1", { fetch: respond(500, "<html>") }),
    ).rejects.toMatchObject({ code: "INTERNAL", status: 500 });
    const offline = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });
    await expect(fetchRealtimeCredentials("s-1", { fetch: offline })).rejects.toMatchObject({
      code: "NETWORK",
    });
  });
});
