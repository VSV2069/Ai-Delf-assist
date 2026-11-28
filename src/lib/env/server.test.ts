import { afterEach, describe, expect, it, vi } from "vitest";

import {
  MissingConfigurationError,
  getServerEnv,
  requireOpenAI,
  requireTavus,
  resetServerEnvCache,
} from "./server";

afterEach(() => {
  vi.unstubAllEnvs();
  resetServerEnvCache();
});

describe("server env", () => {
  it("treats blank values as missing", () => {
    vi.stubEnv("OPENAI_API_KEY", "   ");
    resetServerEnvCache();
    expect(getServerEnv().OPENAI_API_KEY).toBeUndefined();
    expect(() => requireOpenAI()).toThrow(MissingConfigurationError);
  });

  it("returns the OpenAI key when present without leaking it in errors", () => {
    vi.stubEnv("OPENAI_API_KEY", "sk-test-123");
    resetServerEnvCache();
    expect(requireOpenAI().apiKey).toBe("sk-test-123");
  });

  it("defaults the avatar provider to the built-in fallback", () => {
    vi.stubEnv("AVATAR_PROVIDER", "");
    resetServerEnvCache();
    expect(getServerEnv().AVATAR_PROVIDER).toBe("none");
  });

  it("reports exactly which Tavus variables are missing (names only)", () => {
    vi.stubEnv("TAVUS_API_KEY", "secret-value");
    vi.stubEnv("TAVUS_REPLICA_ID", "");
    resetServerEnvCache();
    try {
      requireTavus();
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(MissingConfigurationError);
      const missing = (error as MissingConfigurationError).missing;
      expect(missing).toEqual(["TAVUS_REPLICA_ID"]);
      expect((error as Error).message).not.toContain("secret-value");
    }
  });
});
