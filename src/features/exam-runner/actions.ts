"use server";

import { refresh } from "next/cache";

import type { StageTiming } from "@/ai/exam/exam-machine";
import { speechMetricsSchema, type SpeechMetricsInput } from "@/domain/analytics";
import { isExamCode } from "@/exams/catalog";
import type { ActionResult } from "@/lib/actions/result";
import { failure } from "@/lib/actions/result";
import { getServerEnv } from "@/lib/env/server";
import { saveSpeechAnalytics } from "@/server/analytics";
import { finishExamSession, startExamSession } from "@/server/exam-sessions";
import { ApiError } from "@/server/http";
import { requireOnboardedLearner } from "@/server/learner";
import { transitionSession } from "@/server/sessions";

function fromError(error: unknown, context: string): { ok: false; message: string } {
  if (error instanceof ApiError) return { ok: false, message: error.message };
  return failure("Something went wrong. Please try again.", context, error);
}

/** Creates an exam simulation (session + attempt) and returns its session id. */
export async function startExamAction(code: string): Promise<ActionResult<{ sessionId: string }>> {
  const { user } = await requireOnboardedLearner("/exams");
  if (!isExamCode(code)) return { ok: false, message: "This exam doesn’t exist." };
  if (!getServerEnv().OPENAI_API_KEY) {
    return { ok: false, message: "The AI examiner is not configured on this deployment yet." };
  }
  try {
    const { sessionId } = await startExamSession(user, code);
    refresh();
    return { ok: true, data: { sessionId } };
  } catch (error) {
    return fromError(error, "exam:start");
  }
}

/** The examiner is connected: the session becomes active. */
export async function markExamLiveAction(sessionId: string): Promise<ActionResult> {
  const { user } = await requireOnboardedLearner(`/exam/${sessionId}`);
  try {
    await transitionSession(user, sessionId, "active");
    return { ok: true };
  } catch (error) {
    return fromError(error, "exam:mark-live");
  }
}

export async function finishExamAction(
  sessionId: string,
  outcome: "completed" | "abandoned",
  timings: StageTiming[],
  metrics?: SpeechMetricsInput,
): Promise<ActionResult<{ durationSeconds: number | null; status: string }>> {
  const { user } = await requireOnboardedLearner(`/exam/${sessionId}`);
  try {
    const session = await finishExamSession(user, sessionId, outcome, timings);
    const parsed = metrics ? speechMetricsSchema.safeParse(metrics) : null;
    if (parsed?.success && session.status === "completed") {
      await saveSpeechAnalytics(user, sessionId, parsed.data).catch((error: unknown) =>
        failure("", "exam:save-analytics", error),
      );
    }
    refresh();
    return { ok: true, data: { durationSeconds: session.durationSeconds, status: session.status } };
  } catch (error) {
    return fromError(error, "exam:finish");
  }
}
