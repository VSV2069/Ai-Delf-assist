import "server-only";

import { APIConnectionError, APIError } from "openai";

import { ApiError } from "./http";

/** Maps SDK failures to user-safe errors; logs only status/code, never bodies. */
export function toProviderError(
  error: unknown,
  scope: "realtime" | "evaluation" | "audio" = "realtime",
): ApiError {
  const service =
    scope === "realtime"
      ? "voice service"
      : scope === "audio"
        ? "audio service"
        : "AI feedback service";
  const fallback =
    scope === "realtime"
      ? "The voice service could not start a session."
      : scope === "audio"
        ? "The audio document could not be prepared. Please try again."
        : "Your feedback could not be generated. Please try again.";
  if (error instanceof APIConnectionError) {
    console.error(`[${scope}] provider unreachable`);
    return new ApiError(
      "PROVIDER_ERROR",
      `The ${service} is unreachable right now. Please try again.`,
    );
  }
  if (error instanceof APIError) {
    console.error(
      `[${scope}] provider error (status=${error.status ?? "none"}, code=${error.code ?? "none"})`,
    );
    if (error.status === 429) {
      return new ApiError("RATE_LIMITED", `The ${service} is busy. Please try again shortly.`, {
        headers: { "retry-after": "30" },
        details: { retryAfterSeconds: 30 },
      });
    }
    if (error.status === 401 || error.status === 403) {
      return new ApiError("NOT_CONFIGURED", `The ${service} is not configured correctly.`);
    }
    return new ApiError("PROVIDER_ERROR", fallback);
  }
  console.error(`[${scope}] unexpected provider failure`);
  return new ApiError("PROVIDER_ERROR", fallback);
}
