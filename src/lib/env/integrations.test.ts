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
  it("reports OpenAI as missing with the variable name only", () => {
    const openai = byId(baseEnv, "openai");
    expect(openai.state).toBe("missing");
    expect(openai.missing).toEqual(["OPENAI_API_KEY"]);
  });

  it("never includes secret values", () => {
    const env = { ...baseEnv, OPENAI_API_KEY: "sk-super-secret", SUPABASE_SECRET_KEY: "sb_secret" };
    const serialized = JSON.stringify(getIntegrationStatuses(env));
    expect(serialized).not.toContain("sk-super-secret");
    expect(serialized).not.toContain("sb_secret");
    expect(byId(env, "openai").state).toBe("configured");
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
