/**
 * Security response headers and the Content-Security-Policy (pure; loaded by
 * next.config.ts, so it must not import `@/` modules or anything server-only).
 *
 * Why there is no nonce: Cache Components prerenders static shells that carry
 * Next's inline bootstrap scripts, and the Next 16 CSP guide states that
 * nonces are incompatible with partial prerendering. Inline scripts are
 * therefore allowed, and the policy relies on everything else being tight:
 * scripts only from our origin, no plugins, no framing, no foreign form
 * targets, and network access only to the hosts the browser really needs.
 * See docs/TECHNICAL_ARCHITECTURE.md §11 (#100).
 */

/** The browser posts its WebRTC SDP offer here (src/lib/realtime/connection.ts). */
export const OPENAI_REALTIME_ORIGIN = "https://api.openai.com";
/**
 * The browser opens its Gemini Live WebSocket here with a short-lived,
 * server-minted token (src/lib/realtime/gemini-connection.ts). WebSocket only:
 * the permanent key and every other Gemini call stay on our server.
 */
export const GEMINI_LIVE_ORIGIN = "wss://generativelanguage.googleapis.com";
const SIMLI_DEFAULT_BASE_URL = "https://api.simli.ai";

export interface SecurityHeaderOptions {
  /** `next dev`: React needs eval for its debugging aids; HMR uses a websocket. */
  dev: boolean;
  /** Public site URL; HTTPS turns on HSTS and upgrade-insecure-requests. */
  siteUrl?: string;
  /** Origin of the Simli API when the Simli avatar is configured, else null. */
  simliOrigin: string | null;
  /** Extra connect-src sources (https:// or wss:// origins, optionally `*.`). */
  extraConnectSrc: readonly string[];
}

export interface ResponseHeader {
  key: string;
  value: string;
}

const SOURCE_PATTERN = /^(https|wss):\/\/(\*\.)?[a-z0-9-]+(\.[a-z0-9-]+)+(:\d{1,5})?$/;

/**
 * Parses `CSP_CONNECT_SRC_EXTRA` (comma or space separated). Anything that is
 * not a bare https/wss origin fails loudly at build time instead of silently
 * widening the policy.
 */
export function parseExtraConnectSrc(value: string | undefined): string[] {
  if (!value?.trim()) return [];
  const sources = value
    .split(/[\s,]+/)
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  const invalid = sources.filter((item) => !SOURCE_PATTERN.test(item));
  if (invalid.length > 0) {
    throw new Error(
      `CSP_CONNECT_SRC_EXTRA accepts only https:// or wss:// origins (no paths); invalid: ${invalid.join(", ")}`,
    );
  }
  return [...new Set(sources)];
}

/** Reads the options from the build environment (next.config.ts). */
export function securityHeaderOptionsFromEnv(
  env: Readonly<Record<string, string | undefined>>,
): SecurityHeaderOptions {
  const simliConfigured =
    env.AVATAR_PROVIDER?.trim() === "simli" && !!env.SIMLI_API_KEY && !!env.SIMLI_FACE_ID;
  return {
    dev: env.NODE_ENV === "development",
    siteUrl: env.NEXT_PUBLIC_SITE_URL,
    simliOrigin: simliConfigured
      ? new URL(env.SIMLI_BASE_URL || SIMLI_DEFAULT_BASE_URL).origin
      : null,
    extraConnectSrc: parseExtraConnectSrc(env.CSP_CONNECT_SRC_EXTRA),
  };
}

function isHttps(url: string | undefined): boolean {
  if (!url) return false;
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}

function websocketOrigin(origin: string): string {
  const url = new URL(origin);
  return `${url.protocol === "http:" ? "ws:" : "wss:"}//${url.host}`;
}

export function contentSecurityPolicy(options: SecurityHeaderOptions): string {
  const connect = ["'self'", OPENAI_REALTIME_ORIGIN, GEMINI_LIVE_ORIGIN];
  const scripts = ["'self'", "'unsafe-inline'"];
  if (options.simliOrigin) {
    connect.push(options.simliOrigin, websocketOrigin(options.simliOrigin));
    // simli-client loads its AudioWorklet from a blob: URL it creates itself.
    scripts.push("blob:");
  }
  connect.push(...options.extraConnectSrc);
  if (options.dev) {
    scripts.push("'unsafe-eval'");
    connect.push("ws:");
  }

  const directives: [string, string[]][] = [
    ["default-src", ["'self'"]],
    ["script-src", scripts],
    ["style-src", ["'self'", "'unsafe-inline'"]],
    ["img-src", ["'self'", "data:", "blob:"]],
    ["font-src", ["'self'"]],
    // Model voices and local recordings are blob: URLs; live audio/video use srcObject.
    ["media-src", ["'self'", "blob:"]],
    ["connect-src", [...new Set(connect)]],
    // Same-origin workers only (none are used today; kept strict).
    ["worker-src", ["'self'", "blob:"]],
    ["manifest-src", ["'self'"]],
    ["frame-src", ["'none'"]],
    ["object-src", ["'none'"]],
    ["base-uri", ["'self'"]],
    ["form-action", ["'self'"]],
    ["frame-ancestors", ["'none'"]],
  ];
  const policy = directives.map(([name, values]) => `${name} ${values.join(" ")}`);
  if (!options.dev && isHttps(options.siteUrl)) policy.push("upgrade-insecure-requests");
  return policy.join("; ");
}

/** Only the features the app uses are allowed, and only for our own origin. */
export const PERMISSIONS_POLICY = [
  // Voice only: the app never uses a camera.
  "camera=()",
  "microphone=(self)",
  "autoplay=(self)",
  "fullscreen=(self)",
  "display-capture=()",
  "geolocation=()",
  "payment=()",
  "usb=()",
  "serial=()",
  "hid=()",
].join(", ");

export function securityHeaders(options: SecurityHeaderOptions): ResponseHeader[] {
  const headers: ResponseHeader[] = [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(options) },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: PERMISSIONS_POLICY },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];
  if (!options.dev && isHttps(options.siteUrl)) {
    headers.push({ key: "Strict-Transport-Security", value: "max-age=31536000" });
  }
  return headers;
}
