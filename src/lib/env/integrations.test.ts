import { describe, expect, it } from "vitest";

import { getIntegrationStatuses } from "./integrations";
import type { ServerEnv } from "./server";

const baseEnv: ServerEnv = {
  NODE_ENV: "test",
  SUPABASE_SECRET_KEY: undefined,
  OPENAI_API_KEY: undefined,
  OPENAI_REALTIME_MODEL: undefined,
  OPENAI_REALTIME_VOICE: undefined,
  OPENAI_TRANSCRIPTION_MODEL: undefined,
  OPENAI_ANALYSIS_MODEL: undefined,
  OPENAI_TTS_MODEL: undefined,
  OPENAI_LIVE_ANALYSIS_MODEL: undefined,
  GEMINI_API_KEY: undefined,
  GEMINI_LIVE_MODEL: undefined,
  GEMINI_LIVE_VOICE: undefined,
  GEMINI_TEXT_MODEL: undefined,
  GEMINI_TEXT_FALLBACK_MODEL: undefined,
  GEMINI_TTS_MODEL: undefined,
  GEMINI_TTS_VOICE: undefined,
  GEMINI_BILLING: "free",
  AI_PROVIDER: "auto",
  AVATAR_PROVIDER: "none",
  SIMLI_API_KEY: undefined,
  SIMLI_FACE_ID: undefined,
  TAVUS_API_KEY: undefined,
  TAVUS_REPLICA_ID: undefined,
  TAVUS_PERSONA_ID: undefined,
  ENABLE_INTERNAL_TOOLS: undefined,
};

function byId(env: ServerEnv, id: string) {
  const status = getIntegrationStatuses(env).find((item) => item.id === id);
  if (!status) throw new Error(`missing status ${id}`);
  return status;
}

describe("integration statuses", () => {
  it("reports the AI provider as missing with variable names only", () => {
    const ai = byId(baseEnv, "ai");
    expect(ai.state).toBe("missing");
    expect(ai.missing).toEqual(["GEMINI_API_KEY or OPENAI_API_KEY"]);
  });

  it("uses Gemini when only its key is set, and OpenAI first in auto mode", () => {
    expect(byId({ ...baseEnv, GEMINI_API_KEY: "g" }, "ai")).toMatchObject({
      state: "configured",
      label: expect.stringContaining("Gemini"),
    });
    expect(byId({ ...baseEnv, GEMINI_API_KEY: "g", OPENAI_API_KEY: "o" }, "ai").label).toContain(
      "OpenAI",
    );
  });

  it("names the forced provider's key when it is missing", () => {
    const ai = byId({ ...baseEnv, AI_PROVIDER: "gemini", OPENAI_API_KEY: "o" }, "ai");
    expect(ai.state).toBe("missing");
    expect(ai.missing).toEqual(["GEMINI_API_KEY"]);
  });

  it("never includes secret values", () => {
    const env = {
      ...baseEnv,
      OPENAI_API_KEY: "sk-super-secret",
      GEMINI_API_KEY: "gemini-secret",
      SUPABASE_SECRET_KEY: "sb_secret",
    };
    const serialized = JSON.stringify(getIntegrationStatuses(env));
    expect(serialized).not.toContain("sk-super-secret");
    expect(serialized).not.toContain("gemini-secret");
    expect(serialized).not.toContain("sb_secret");
    expect(byId(env, "ai").state).toBe("configured");
  });

  it("treats the built-in fallback avatar as configured", () => {
    expect(byId(baseEnv, "avatar").state).toBe("configured");
  });

  it("lists missing Simli credentials when Simli is selected", () => {
    const avatar = byId({ ...baseEnv, AVATAR_PROVIDER: "simli", SIMLI_API_KEY: "k" }, "avatar");
    expect(avatar.state).toBe("missing");
    expect(avatar.missing).toEqual(["SIMLI_FACE_ID"]);
  });
});

describe("isNotASecretKey", () => {
  it("rejects publishable and anon keys, accepts secret ones", async () => {
    const { isNotASecretKey } = await import("./server");
    const jwt = (role: string) =>
      `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.sig`;
    expect(isNotASecretKey("sb_publishable_abc")).toBe(true);
    expect(isNotASecretKey(jwt("anon"))).toBe(true);
    expect(isNotASecretKey(jwt("service_role"))).toBe(false);
    expect(isNotASecretKey("sb_secret_abc")).toBe(false);
  });
});
