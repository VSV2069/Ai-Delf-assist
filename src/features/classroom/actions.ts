"use server";

import { refresh } from "next/cache";

import type { ActionResult } from "@/lib/actions/result";
import { failure } from "@/lib/actions/result";
import { speechMetricsSchema, type SpeechMetricsInput } from "@/domain/analytics";
import { createSessionSchema, type CreateSessionInput } from "@/domain/sessions";
import { getServerEnv } from "@/lib/env/server";
import { saveSpeechAnalytics } from "@/server/analytics";
import { ApiError } from "@/server/http";
import { requireOnboardedLearner } from "@/server/learner";
import { createLearningSession, transitionSession } from "@/server/sessions";

const NOT_CONFIGURED = "The AI classroom is not configured on this deployment yet.";

function fromApiError(error: unknown, context: string): { ok: false; message: string } {
  if (error instanceof ApiError) return { ok: false, message: error.message };
  return failure("Something went wrong. Please try again.", context, error);
}

/** Creates a session and returns its id; the client then opens the classroom. */
export async function startSessionAction(
  input: CreateSessionInput,
): Promise<ActionResult<{ sessionId: string }>> {
  const { user, profile } = await requireOnboardedLearner("/dashboard");
  const parsed = createSessionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "This lesson can’t be started." };
  // Don't create sessions that can never connect.
  if (!getServerEnv().OPENAI_API_KEY) return { ok: false, message: NOT_CONFIGURED };
  try {
    const session = await createLearningSession(user, profile.current_level, parsed.data);
    refresh();
    return { ok: true, data: { sessionId: session.id } };
  } catch (error) {
    return fromApiError(error, "classroom:start-session");
  }
}

/** Marks the session active once the teacher is connected (idempotent). */
export async function markSessionLiveAction(sessionId: string): Promise<ActionResult> {
  const { user } = await requireOnboardedLearner(`/classroom/${sessionId}`);
  try {
    await transitionSession(user, sessionId, "active");
    return { ok: true };
  } catch (error) {
    return fromApiError(error, "classroom:mark-live");
  }
}

/**
 * Completes the session (server-computed duration) and stores the learner's
 * speech metrics when provided; refreshes kept routes.
 */
export async function completeSessionAction(
  sessionId: string,
  metrics?: SpeechMetricsInput,
): Promise<ActionResult<{ durationSeconds: number | null }>> {
  const { user } = await requireOnboardedLearner(`/classroom/${sessionId}`);
  try {
    const session = await transitionSession(user, sessionId, "completed");
    const parsed = metrics ? speechMetricsSchema.safeParse(metrics) : null;
    if (parsed?.success) {
      // Metrics are useful, not essential: a failure must not undo the completion.
      await saveSpeechAnalytics(user, sessionId, parsed.data, {
        allowVision: session.kind !== "exam",
      }).catch((error: unknown) => failure("", "classroom:save-analytics", error));
    }
    refresh();
    return { ok: true, data: { durationSeconds: session.durationSeconds } };
  } catch (error) {
    return fromApiError(error, "classroom:complete");
  }
}
