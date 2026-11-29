import "server-only";

import type { createSupabaseServerClient } from "@/lib/supabase/server";

import { ApiError } from "./http";

type ServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

/** Per-learner limits for expensive or abusable endpoints. */
export const RATE_LIMITS = {
  createSession: { bucket: "sessions:create", limit: 30, windowSeconds: 3600 },
  realtimeSecret: { bucket: "realtime:client_secret", limit: 20, windowSeconds: 3600 },
  evaluation: { bucket: "evaluation", limit: 20, windowSeconds: 3600 },
  // Text-to-speech of the C2 audio document: one per attempt, plus retries.
  examAudio: { bucket: "exam:audio", limit: 6, windowSeconds: 3600 },
  // Learning Center recordings (listening, pronunciation model voice), fetched once per page.
  learnAudio: { bucket: "learn:audio", limit: 30, windowSeconds: 3600 },
  // Writing feedback (one Responses call per submission).
  writingFeedback: { bucket: "learn:writing", limit: 20, windowSeconds: 3600 },
  // One per finished learner turn; a long lesson stays well below it.
  turnAnalysis: { bucket: "analysis:turn", limit: 240, windowSeconds: 3600 },
  // Batched every few seconds while live; generous for long lessons, bounded for abuse.
  avatarSession: { bucket: "avatar:session", limit: 30, windowSeconds: 3600 },
  transcriptSync: { bucket: "sessions:messages", limit: 900, windowSeconds: 3600 },
} as const;

export type RateLimitName = keyof typeof RATE_LIMITS;

/**
 * Consumes one unit from the caller's budget (Postgres consume_rate_limit,
 * keyed by auth.uid()). Throws a 429 ApiError with Retry-After when exhausted.
 */
export async function enforceRateLimit(supabase: ServerClient, name: RateLimitName): Promise<void> {
  const { bucket, limit, windowSeconds } = RATE_LIMITS[name];
  const { data, error } = await supabase.rpc("consume_rate_limit", {
    p_bucket: bucket,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) throw error;
  const result = data?.[0];
  if (!result?.allowed) {
    const retryAfter = result
      ? Math.max(1, Math.ceil((Date.parse(result.reset_at) - Date.now()) / 1000))
      : windowSeconds;
    throw new ApiError(
      "RATE_LIMITED",
      "You’ve reached the limit for now. Please try again later.",
      {
        headers: { "retry-after": String(retryAfter) },
        details: { retryAfterSeconds: retryAfter },
      },
    );
  }
}
