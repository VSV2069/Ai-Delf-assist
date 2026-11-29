import "server-only";

import { z } from "zod";

import { buildExamPlan } from "@/ai/exam/instructions";
import type { SessionPlan } from "@/ai/conversation/types";
import type { StageTiming } from "@/ai/exam/exam-machine";
import {
  EXAM_CODES,
  getExam,
  getScenarios,
  isExamCode,
  pickScenario,
  type ExamCode,
  type ExamDefinition,
  type ExamScenario,
} from "@/exams";
import { candidateMaterial, type CandidateMaterial } from "@/exams/candidate";
import type { SessionDto } from "@/domain/sessions";
import type { Json } from "@/lib/supabase/database.types";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { SessionUser } from "./auth/session";
import { ApiError } from "./http";
import { getPreferences } from "./learner";
import { getProfile } from "./profiles";
import { enforceRateLimit } from "./rate-limit";
import { getOwnSession, toSessionDto, transitionSession } from "./sessions";

/** Levels whose runner has been tested end to end (all six since Day 15). */
export const RUNNABLE_EXAMS: readonly ExamCode[] = EXAM_CODES;

type ServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

/** Creates an exam session + attempt with the least-used scenario. */
export async function startExamSession(
  user: SessionUser,
  code: ExamCode,
): Promise<{ sessionId: string }> {
  if (!RUNNABLE_EXAMS.includes(code)) {
    throw new ApiError("INVALID_STATE", "This simulation is not available yet.");
  }
  const exam = getExam(code);
  const supabase = await createSupabaseServerClient();
  await enforceRateLimit(supabase, "createSession");

  const previous = await supabase
    .from("exam_attempts")
    .select("scenario_key")
    .eq("user_id", user.id)
    .eq("exam_code", code);
  if (previous.error) throw previous.error;
  const scenario = pickScenario(
    code,
    (previous.data ?? []).map((row) => row.scenario_key),
  );

  const session = await supabase
    .from("learning_sessions")
    .insert({ user_id: user.id, kind: "exam", mode: "examiner", level: exam.level })
    .select("id")
    .single();
  if (session.error) throw session.error;

  const attempt = await supabase.from("exam_attempts").insert({
    user_id: user.id,
    session_id: session.data.id,
    exam_code: code,
    level: exam.level,
    definition_version: exam.version,
    scenario_key: scenario.key,
  });
  if (attempt.error) {
    // Don't leave an exam session without its attempt.
    await supabase
      .from("learning_sessions")
      .delete()
      .eq("id", session.data.id)
      .eq("user_id", user.id);
    throw attempt.error;
  }
  return { sessionId: session.data.id };
}

interface AttemptRow {
  id: string;
  exam_code: string;
  scenario_key: string;
  status: "in_progress" | "completed" | "abandoned";
  definition_version: string;
}

async function getAttempt(
  supabase: ServerClient,
  user: SessionUser,
  sessionId: string,
): Promise<AttemptRow> {
  const { data, error } = await supabase
    .from("exam_attempts")
    .select("id, exam_code, scenario_key, status, definition_version")
    .eq("session_id", sessionId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new ApiError("NOT_FOUND", "Exam not found.");
  return data;
}

function resolve(attempt: AttemptRow): { exam: ExamDefinition; scenario: ExamScenario } {
  if (!isExamCode(attempt.exam_code)) throw new ApiError("NOT_FOUND", "Exam not found.");
  const exam = getExam(attempt.exam_code);
  const scenario = getScenarios(attempt.exam_code).find(
    (item) => item.key === attempt.scenario_key,
  );
  if (!scenario) throw new ApiError("NOT_FOUND", "This exam scenario is no longer available.");
  return { exam, scenario };
}

/** Realtime plan for an exam session (examiner instructions stay on the server). */
export async function buildExamSessionPlan(
  user: SessionUser,
  session: SessionDto,
): Promise<SessionPlan> {
  const supabase = await createSupabaseServerClient();
  const [attempt, profile, preferences] = await Promise.all([
    getAttempt(supabase, user, session.id),
    getProfile(user),
    getPreferences(user),
  ]);
  if (attempt.status !== "in_progress")
    throw new ApiError("INVALID_STATE", "This exam has already ended.");
  const { exam, scenario } = resolve(attempt);
  return buildExamPlan(exam, scenario, {
    candidateName: profile?.display_name,
    pauses: {
      nudgeSeconds: preferences?.pause_nudge_seconds ?? 8,
      helpSeconds: preferences?.pause_help_seconds ?? 20,
    },
  });
}

export interface ExamRunData {
  session: SessionDto;
  attemptStatus: AttemptRow["status"];
  code: ExamCode;
  scenarioTitle: string;
  /** Candidate-facing material by stage key. */
  materials: Record<string, CandidateMaterial | null>;
  teacherAvailable: boolean;
}

export async function loadExamRun(
  user: SessionUser,
  sessionId: string,
  teacherAvailable: boolean,
): Promise<ExamRunData | null> {
  if (!z.uuid().safeParse(sessionId).success) return null;
  let session: SessionDto;
  try {
    session = toSessionDto(await getOwnSession(user, sessionId));
  } catch (error) {
    if (error instanceof ApiError && error.code === "NOT_FOUND") return null;
    throw error;
  }
  if (session.kind !== "exam") return null;
  const supabase = await createSupabaseServerClient();
  let attempt: AttemptRow;
  try {
    attempt = await getAttempt(supabase, user, sessionId);
  } catch (error) {
    if (error instanceof ApiError && error.code === "NOT_FOUND") return null;
    throw error;
  }
  const { exam, scenario } = resolve(attempt);
  return {
    session,
    attemptStatus: attempt.status,
    code: exam.code,
    scenarioTitle: scenario.title,
    materials: Object.fromEntries(
      exam.stages.map((stage) => [stage.key, candidateMaterial(scenario.stages[stage.key])]),
    ),
    teacherAvailable,
  };
}

const stageTimingSchema = z.object({
  stageKey: z.string().regex(/^[a-z0-9_]{1,64}$/),
  startedAt: z.iso.datetime(),
  endedAt: z.iso.datetime().nullable(),
  fromSequence: z.int().min(0).max(100_000).optional(),
});
export const stageTimingsSchema = z.array(stageTimingSchema).max(10);

/** Ends the attempt (completed or abandoned) and its session; records stage timings. */
export async function finishExamSession(
  user: SessionUser,
  sessionId: string,
  outcome: "completed" | "abandoned",
  timings: StageTiming[],
): Promise<SessionDto> {
  const supabase = await createSupabaseServerClient();
  const attempt = await getAttempt(supabase, user, sessionId);
  const { exam } = resolve(attempt);
  const known = new Set(exam.stages.map((stage) => stage.key));
  const clean = stageTimingsSchema.parse(timings).filter((timing) => known.has(timing.stageKey));

  const current = toSessionDto(await getOwnSession(user, sessionId));
  // A session never started (no realtime connection yet) can only be abandoned.
  const sessionOutcome = current.status === "created" ? "abandoned" : outcome;
  const session = await transitionSession(user, sessionId, sessionOutcome);

  if (attempt.status === "in_progress") {
    const status = sessionOutcome === "completed" ? "completed" : "abandoned";
    const { error } = await supabase
      .from("exam_attempts")
      .update({
        status,
        completed_at: status === "completed" ? new Date().toISOString() : null,
        stage_timings: clean as unknown as Json,
        current_stage_key: clean.at(-1)?.stageKey ?? null,
      })
      .eq("id", attempt.id)
      .eq("user_id", user.id);
    if (error) throw error;
  }
  return session;
}
