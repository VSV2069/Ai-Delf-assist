import "server-only";

import { APIConnectionError, APIError } from "openai";

import { ApiError } from "./http";

/** Maps SDK failures to user-safe errors; logs only status/code, never bodies. */
export function toProviderError(
  error: unknown,
  scope: "realtime" | "evaluation" = "realtime",
): ApiError {
  const service = scope === "realtime" ? "voice service" : "AI feedback service";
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
    return new ApiError(
      "PROVIDER_ERROR",
      scope === "realtime"
        ? "The voice service could not start a session."
        : "Your feedback could not be generated. Please try again.",
    );
  }
  console.error(`[${scope}] unexpected provider failure`);
  return new ApiError(
    "PROVIDER_ERROR",
    scope === "realtime"
      ? "The voice service could not start a session."
      : "Your feedback could not be generated. Please try again.",
  );
}
