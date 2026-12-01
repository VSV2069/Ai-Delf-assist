import { z } from "zod";

const credentialsSchema = z.object({
  credentials: z.object({
    /** Which voice transport to open (older servers send no provider: OpenAI). */
    provider: z.enum(["openai", "gemini"]).default("openai"),
    /** OpenAI client secret, or the Gemini ephemeral token name (`auth_tokens/…`). */
    clientSecret: z.string().min(1),
    /** Gemini only: API version the token works with. */
    apiVersion: z.string().optional(),
    expiresAt: z.string(),
    model: z.string(),
    engineVersion: z.string(),
    plan: z.object({
      speechSpeed: z.number(),
      pauses: z.object({ nudgeSeconds: z.number(), helpSeconds: z.number() }),
    }),
  }),
});
export type BrowserRealtimeCredentials = z.infer<typeof credentialsSchema>["credentials"];

const errorEnvelopeSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.record(z.string(), z.unknown()).optional(),
  }),
});

/** A failed credential request, with the server's user-safe message. */
export class CredentialsError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: Record<string, unknown>;

  constructor(code: string, message: string, status: number, details?: Record<string, unknown>) {
    super(message);
    this.name = "CredentialsError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

/** Asks our server for a short-lived realtime credential for `sessionId`. */
export async function fetchRealtimeCredentials(
  sessionId: string,
  options: { fetch?: typeof fetch; signal?: AbortSignal } = {},
): Promise<BrowserRealtimeCredentials> {
  const doFetch = options.fetch ?? fetch;
  let response: Response;
  try {
    response = await doFetch("/api/realtime/client-secret", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sessionId }),
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new CredentialsError("NETWORK", "Check your internet connection and try again.", 0);
  }

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const envelope = errorEnvelopeSchema.safeParse(body);
    if (envelope.success) {
      const { code, message, details } = envelope.data.error;
      throw new CredentialsError(code, message, response.status, details);
    }
    throw new CredentialsError(
      "INTERNAL",
      "Something went wrong. Please try again.",
      response.status,
    );
  }
  const parsed = credentialsSchema.safeParse(body);
  if (!parsed.success) {
    throw new CredentialsError(
      "INTERNAL",
      "Something went wrong. Please try again.",
      response.status,
    );
  }
  return parsed.data.credentials;
}
