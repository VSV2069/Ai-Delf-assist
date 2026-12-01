import { describe, expect, it } from "vitest";

import {
  contentSecurityPolicy,
  parseExtraConnectSrc,
  securityHeaderOptionsFromEnv,
  securityHeaders,
  type SecurityHeaderOptions,
} from "./headers";

const production: SecurityHeaderOptions = {
  dev: false,
  siteUrl: "https://delf.example.com",
  simliOrigin: null,
  extraConnectSrc: [],
};

function directives(policy: string): Map<string, string[]> {
  return new Map(
    policy.split("; ").map((directive) => {
      const [name, ...values] = directive.split(" ");
      return [name!, values];
    }),
  );
}

describe("content security policy", () => {
  it("is strict by default in production", () => {
    const policy = directives(contentSecurityPolicy(production));
    expect(policy.get("default-src")).toEqual(["'self'"]);
    // No Wasm since the camera analysis was removed.
    expect(policy.get("script-src")).toEqual(["'self'", "'unsafe-inline'"]);
    // The browser talks to our origin and to OpenAI's SDP endpoint only — never Supabase.
    // OpenAI Realtime (WebRTC SDP) and Gemini Live (WebSocket, wss only) — nothing else.
    expect(policy.get("connect-src")).toEqual([
      "'self'",
      "https://api.openai.com",
      "wss://generativelanguage.googleapis.com",
    ]);
    expect(policy.get("object-src")).toEqual(["'none'"]);
    expect(policy.get("frame-ancestors")).toEqual(["'none'"]);
    expect(policy.get("frame-src")).toEqual(["'none'"]);
    expect(policy.get("form-action")).toEqual(["'self'"]);
    expect(policy.get("base-uri")).toEqual(["'self'"]);
    expect(policy.has("upgrade-insecure-requests")).toBe(true);
    expect(contentSecurityPolicy(production)).not.toContain(" 'unsafe-eval'");
  });

  it("relaxes only what next dev needs", () => {
    const policy = directives(contentSecurityPolicy({ ...production, dev: true }));
    expect(policy.get("script-src")).toContain("'unsafe-eval'");
    expect(policy.get("connect-src")).toContain("ws:");
    expect(policy.has("upgrade-insecure-requests")).toBe(false);
  });

  it("does not upgrade requests on a plain-http site (local production runs)", () => {
    const policy = contentSecurityPolicy({ ...production, siteUrl: "http://127.0.0.1:3300" });
    expect(policy).not.toContain("upgrade-insecure-requests");
  });

  it("adds Simli's origins and its blob: worklet only when Simli is configured", () => {
    const policy = directives(
      contentSecurityPolicy({ ...production, simliOrigin: "https://api.simli.ai" }),
    );
    expect(policy.get("connect-src")).toEqual([
      "'self'",
      "https://api.openai.com",
      "wss://generativelanguage.googleapis.com",
      "https://api.simli.ai",
      "wss://api.simli.ai",
    ]);
    expect(policy.get("script-src")).toContain("blob:");
  });

  it("appends validated extra connect sources", () => {
    const policy = directives(
      contentSecurityPolicy({ ...production, extraConnectSrc: ["wss://*.livekit.cloud"] }),
    );
    expect(policy.get("connect-src")).toContain("wss://*.livekit.cloud");
  });
});

describe("extra connect sources", () => {
  it("accepts bare https/wss origins, deduplicated", () => {
    expect(
      parseExtraConnectSrc(
        "wss://*.livekit.cloud, https://example.com:8443  wss://*.livekit.cloud",
      ),
    ).toEqual(["wss://*.livekit.cloud", "https://example.com:8443"]);
    expect(parseExtraConnectSrc(undefined)).toEqual([]);
    expect(parseExtraConnectSrc("  ")).toEqual([]);
  });

  it.each(["*", "https:", "http://example.com", "https://example.com/path", "'unsafe-eval'"])(
    "refuses %s",
    (value) => {
      expect(() => parseExtraConnectSrc(value)).toThrow(/CSP_CONNECT_SRC_EXTRA/);
    },
  );
});

describe("options from the environment", () => {
  it("enables Simli only with the provider and both credentials", () => {
    expect(securityHeaderOptionsFromEnv({ AVATAR_PROVIDER: "simli" }).simliOrigin).toBeNull();
    expect(
      securityHeaderOptionsFromEnv({
        AVATAR_PROVIDER: "simli",
        SIMLI_API_KEY: "k",
        SIMLI_FACE_ID: "f",
      }).simliOrigin,
    ).toBe("https://api.simli.ai");
    expect(
      securityHeaderOptionsFromEnv({
        AVATAR_PROVIDER: "simli",
        SIMLI_API_KEY: "k",
        SIMLI_FACE_ID: "f",
        SIMLI_BASE_URL: "https://simli.example.com/api",
      }).simliOrigin,
    ).toBe("https://simli.example.com");
  });

  it("reads dev mode and the site URL", () => {
    const options = securityHeaderOptionsFromEnv({
      NODE_ENV: "development",
      NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
    });
    expect(options).toMatchObject({ dev: true, siteUrl: "http://localhost:3000" });
  });
});

describe("security headers", () => {
  it("sends the hardening headers, HSTS only over HTTPS in production", () => {
    const keys = securityHeaders(production).map((header) => header.key);
    expect(keys).toEqual([
      "Content-Security-Policy",
      "X-Content-Type-Options",
      "X-Frame-Options",
      "Referrer-Policy",
      "Permissions-Policy",
      "Cross-Origin-Opener-Policy",
      "Strict-Transport-Security",
    ]);
    expect(
      securityHeaders({ ...production, siteUrl: "http://127.0.0.1:3300" }).map((h) => h.key),
    ).not.toContain("Strict-Transport-Security");
    const permissions = securityHeaders(production).find(
      (header) => header.key === "Permissions-Policy",
    )!.value;
    expect(permissions).toContain("camera=()");
    expect(permissions).toContain("microphone=(self)");
    expect(permissions).toContain("geolocation=()");
  });
});
