import { ApiError as GeminiApiError } from "@google/genai";
import { APIConnectionError, APIError } from "openai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ConversationContext } from "@/ai/conversation/types";
import { resetServerEnvCache } from "@/lib/env/server";

import { createFakeSupabase } from "../../tests/helpers/fake-supabase";

let fake = createFakeSupabase();
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: async () => fake.client }));

const context: ConversationContext = {
  learner: {
    displayName: "Marie",
    level: "B1",
    targetLevel: "B2",
    objective: "delf_exam",
    mainDifficulty: "grammar",
    supportLanguage: "en",
  },
  mode: "friendly",
  style: "balanced",
  activity: { kind: "free_practice", topicHint: "le cinéma" },
  memory: { recurringIssues: [], lastSessionSummary: null },
  timing: { plannedMinutes: 10 },
  speechSpeed: 1,
  pauses: { nudgeSeconds: 8, helpSeconds: 20 },
};
const buildConversationContext = vi.fn(async () => context);
vi.mock("./conversation-context", () => ({
  buildConversationContext: (...args: unknown[]) => buildConversationContext(...(args as [])),
}));

const { mintRealtimeCredentials, toProviderError } = await import("./realtime");
const { ApiError } = await import("./http");
const { MissingConfigurationError } = await import("@/lib/env/server");

const user = { id: "user-1", email: "m@example.com" };
const SESSION_ID = "6f9619ff-8b86-4d11-b42d-00c04fc964ff";
const sessionRow = (status: string) => ({
  id: SESSION_ID,
  kind: "practice",
  mode: "friendly",
  level: "B1",
  status,
  material_id: null,
  topic: "le cinéma",
  started_at: null,
  ended_at: null,
  duration_seconds: null,
});
const allowed = {
  data: [{ allowed: true, remaining: 19, reset_at: new Date(Date.now() + 3600_000).toISOString() }],
  error: null,
};

function fakeOpenAI(result: () => Promise<unknown>) {
  const create = vi.fn((request: unknown) => {
    void request;
    return result();
  });
  const factory = vi.fn((apiKey: string) => {
    void apiKey;
    return { create } as never;
  });
  return { create, factory };
}

beforeEach(() => {
  fake = createFakeSupabase();
  buildConversationContext.mockClear();
  vi.stubEnv("OPENAI_API_KEY", "sk-test-permanent");
  resetServerEnvCache();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  resetServerEnvCache();
});

describe("mintRealtimeCredentials", () => {
  it("mints an ephemeral secret with server-composed instructions", async () => {
    fake.queue("learning_sessions", "select", { data: sessionRow("created"), error: null });
    fake.rpcResult("consume_rate_limit", allowed);
    const openai = fakeOpenAI(async () => ({
      value: "ek_test_ephemeral",
      expires_at: 1_800_000_000,
      session: {},
    }));

    const credentials = await mintRealtimeCredentials(user, SESSION_ID, {
      clientSecrets: openai.factory,
    });

    expect(openai.factory).toHaveBeenCalledWith("sk-test-permanent", undefined);
    const request = openai.create.mock.calls[0]?.[0] as unknown as {
      session: { model: string; instructions: string; audio: { output: { voice: string } } };
    };
    expect(request.session.model).toBe("gpt-realtime-2.1");
    expect(request.session.audio.output.voice).toBe("marin");
    expect(request.session.instructions).toContain("le cinéma");
    expect(fake.client.rpc).toHaveBeenCalledWith("consume_rate_limit", {
      p_bucket: "realtime:client_secret",
      p_limit: 20,
      p_window_seconds: 3600,
    });
    expect(credentials).toEqual({
      provider: "openai",
      clientSecret: "ek_test_ephemeral",
      expiresAt: new Date(1_800_000_000_000).toISOString(),
      model: "gpt-realtime-2.1",
      engineVersion: expect.any(String),
      plan: { speechSpeed: expect.any(Number), pauses: { nudgeSeconds: 8, helpSeconds: 20 } },
    });
    expect(JSON.stringify(credentials)).not.toContain("sk-test-permanent");
    const metadata = fake.calls.find((call) => call.op === "update");
    expect(metadata).toMatchObject({
      table: "learning_sessions",
      payload: { realtime_model: "gpt-realtime-2.1" },
      filters: [
        ["eq", "id", SESSION_ID],
        ["eq", "user_id", "user-1"],
      ],
    });
    expect(credentials).not.toHaveProperty("instructions");
  });

  it("honours model and voice overrides from the environment", async () => {
    vi.stubEnv("OPENAI_REALTIME_MODEL", "gpt-realtime-2.1-mini");
    vi.stubEnv("OPENAI_REALTIME_VOICE", "cedar");
    resetServerEnvCache();
    fake.queue("learning_sessions", "select", { data: sessionRow("active"), error: null });
    fake.rpcResult("consume_rate_limit", allowed);
    const openai = fakeOpenAI(async () => ({ value: "ek_x", expires_at: 1, session: {} }));

    const credentials = await mintRealtimeCredentials(user, SESSION_ID, {
      clientSecrets: openai.factory,
    });
    const request = openai.create.mock.calls[0]?.[0] as unknown as {
      session: { model: string; audio: { output: { voice: string } } };
    };
    expect(request.session.model).toBe("gpt-realtime-2.1-mini");
    expect(request.session.audio.output.voice).toBe("cedar");
    expect(credentials.model).toBe("gpt-realtime-2.1-mini");
  });

  it("refuses sessions that have ended", async () => {
    fake.queue("learning_sessions", "select", { data: sessionRow("completed"), error: null });
    const openai = fakeOpenAI(async () => ({}));
    await expect(
      mintRealtimeCredentials(user, SESSION_ID, { clientSecrets: openai.factory }),
    ).rejects.toMatchObject({ code: "INVALID_STATE" });
    expect(openai.create).not.toHaveBeenCalled();
    expect(fake.client.rpc).not.toHaveBeenCalled();
  });

  it("reports a missing key as not configured before consuming the rate limit", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    resetServerEnvCache();
    fake.queue("learning_sessions", "select", { data: sessionRow("created"), error: null });
    await expect(mintRealtimeCredentials(user, SESSION_ID)).rejects.toBeInstanceOf(
      MissingConfigurationError,
    );
    expect(fake.client.rpc).not.toHaveBeenCalled();
  });

  it("does not call the provider when the learner is rate-limited", async () => {
    fake.queue("learning_sessions", "select", { data: sessionRow("created"), error: null });
    fake.rpcResult("consume_rate_limit", {
      data: [
        { allowed: false, remaining: 0, reset_at: new Date(Date.now() + 60_000).toISOString() },
      ],
      error: null,
    });
    const openai = fakeOpenAI(async () => ({}));
    await expect(
      mintRealtimeCredentials(user, SESSION_ID, { clientSecrets: openai.factory }),
    ).rejects.toMatchObject({ code: "RATE_LIMITED" });
    expect(openai.create).not.toHaveBeenCalled();
  });

  it("maps provider failures to user-safe errors", async () => {
    fake.queue("learning_sessions", "select", { data: sessionRow("created"), error: null });
    fake.rpcResult("consume_rate_limit", allowed);
    const openai = fakeOpenAI(async () => {
      throw APIError.generate(
        500,
        { error: { message: "internal detail", code: "server_error" } },
        undefined,
        new Headers(),
      );
    });
    const error = await mintRealtimeCredentials(user, SESSION_ID, {
      clientSecrets: openai.factory,
    }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: "PROVIDER_ERROR" });
    expect((error as Error).message).not.toContain("internal detail");
  });

  it("rejects an empty secret from the provider", async () => {
    fake.queue("learning_sessions", "select", { data: sessionRow("created"), error: null });
    fake.rpcResult("consume_rate_limit", allowed);
    const openai = fakeOpenAI(async () => ({ value: "", expires_at: 1, session: {} }));
    await expect(
      mintRealtimeCredentials(user, SESSION_ID, { clientSecrets: openai.factory }),
    ).rejects.toMatchObject({ code: "PROVIDER_ERROR" });
  });
});

describe("mintRealtimeCredentials with Gemini", () => {
  function fakeGemini(result: () => Promise<unknown>) {
    const create = vi.fn((request: unknown) => {
      void request;
      return result();
    });
    const factory = vi.fn((apiKey: string) => {
      void apiKey;
      return { create } as never;
    });
    return { create, factory };
  }

  beforeEach(() => {
    vi.stubEnv("OPENAI_API_KEY", "");
    vi.stubEnv("GEMINI_API_KEY", "gemini-test-permanent");
    resetServerEnvCache();
  });

  it("mints a one-use ephemeral token with the session locked inside it", async () => {
    fake.queue("learning_sessions", "select", { data: sessionRow("created"), error: null });
    fake.rpcResult("consume_rate_limit", allowed);
    const gemini = fakeGemini(async () => ({
      name: "auth_tokens/eph-1",
      newSessionExpireTime: "2026-12-01T10:01:00Z",
    }));

    const credentials = await mintRealtimeCredentials(user, SESSION_ID, {
      geminiTokens: gemini.factory,
      now: () => new Date("2026-12-01T10:00:00Z"),
    });

    expect(gemini.factory).toHaveBeenCalledWith("gemini-test-permanent", undefined);
    const request = gemini.create.mock.calls[0]?.[0] as unknown as {
      config: {
        uses: number;
        expireTime: string;
        newSessionExpireTime: string;
        lockAdditionalFields: string[];
        liveConnectConstraints: {
          model: string;
          config: { systemInstruction: string; enableAffectiveDialog?: boolean };
        };
      };
    };
    expect(request.config.uses).toBe(1);
    expect(request.config.newSessionExpireTime).toBe("2026-12-01T10:01:00.000Z");
    expect(request.config.expireTime).toBe("2026-12-01T11:30:00.000Z");
    expect(request.config.lockAdditionalFields).toEqual(["tools"]);
    expect(request.config.liveConnectConstraints.model).toBe("gemini-3.8-live");
    expect(request.config.liveConnectConstraints.config.systemInstruction).toContain("le cinéma");
    expect(request.config.liveConnectConstraints.config).not.toHaveProperty(
      "enableAffectiveDialog",
    );
    expect(credentials).toEqual({
      provider: "gemini",
      clientSecret: "auth_tokens/eph-1",
      apiVersion: "v1beta",
      expiresAt: "2026-12-01T10:01:00Z",
      model: "gemini-3.8-live",
      engineVersion: expect.any(String),
      plan: { speechSpeed: expect.any(Number), pauses: { nudgeSeconds: 8, helpSeconds: 20 } },
    });
    const serialized = JSON.stringify(credentials);
    expect(serialized).not.toContain("gemini-test-permanent");
    expect(serialized).not.toContain("le cinéma");
    expect(fake.calls.find((call) => call.op === "update")).toMatchObject({
      payload: { realtime_model: "gemini-3.8-live" },
    });
  });

  it("prefers OpenAI in auto mode when both keys are set, and honours AI_PROVIDER", async () => {
    vi.stubEnv("OPENAI_API_KEY", "sk-test-permanent");
    vi.stubEnv("AI_PROVIDER", "gemini");
    resetServerEnvCache();
    fake.queue("learning_sessions", "select", { data: sessionRow("created"), error: null });
    fake.rpcResult("consume_rate_limit", allowed);
    const gemini = fakeGemini(async () => ({ name: "auth_tokens/eph-2" }));
    const openai = fakeOpenAI(async () => ({}));
    const credentials = await mintRealtimeCredentials(user, SESSION_ID, {
      geminiTokens: gemini.factory,
      clientSecrets: openai.factory,
    });
    expect(credentials.provider).toBe("gemini");
    expect(openai.create).not.toHaveBeenCalled();
  });

  it("names both keys when no provider is configured", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    resetServerEnvCache();
    fake.queue("learning_sessions", "select", { data: sessionRow("created"), error: null });
    const error = await mintRealtimeCredentials(user, SESSION_ID).catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(MissingConfigurationError);
    expect((error as InstanceType<typeof MissingConfigurationError>).missing).toEqual([
      "GEMINI_API_KEY or OPENAI_API_KEY",
    ]);
    expect(fake.client.rpc).not.toHaveBeenCalled();
  });

  it("maps Gemini failures to user-safe errors", async () => {
    fake.queue("learning_sessions", "select", { data: sessionRow("created"), error: null });
    fake.rpcResult("consume_rate_limit", allowed);
    const gemini = fakeGemini(async () => {
      throw new GeminiApiError({ message: "quota detail", status: 429 });
    });
    const error = await mintRealtimeCredentials(user, SESSION_ID, {
      geminiTokens: gemini.factory,
    }).catch((caught: unknown) => caught);
    expect(error).toMatchObject({ code: "RATE_LIMITED" });
    expect((error as Error).message).not.toContain("quota detail");
  });

  it("rejects a token that isn't an auth_tokens/ name", async () => {
    fake.queue("learning_sessions", "select", { data: sessionRow("created"), error: null });
    fake.rpcResult("consume_rate_limit", allowed);
    const gemini = fakeGemini(async () => ({ name: "something-else" }));
    await expect(
      mintRealtimeCredentials(user, SESSION_ID, { geminiTokens: gemini.factory }),
    ).rejects.toMatchObject({ code: "PROVIDER_ERROR" });
  });
});

describe("toProviderError", () => {
  const generate = (status: number) =>
    APIError.generate(status, { error: { message: "x" } }, undefined, new Headers());

  it("maps 429 to RATE_LIMITED with Retry-After", () => {
    const error = toProviderError(generate(429));
    expect(error.code).toBe("RATE_LIMITED");
    expect(error.headers).toEqual({ "retry-after": "30" });
  });

  it("maps auth failures to NOT_CONFIGURED", () => {
    expect(toProviderError(generate(401)).code).toBe("NOT_CONFIGURED");
    expect(toProviderError(generate(403)).code).toBe("NOT_CONFIGURED");
  });

  it("maps connection failures and unknown errors to PROVIDER_ERROR", () => {
    expect(toProviderError(new APIConnectionError({ message: "offline" })).code).toBe(
      "PROVIDER_ERROR",
    );
    expect(toProviderError(new Error("boom")).code).toBe("PROVIDER_ERROR");
  });
});
