import "server-only";

import {
  canTransition,
  computeDurationSeconds,
  type CreateSessionInput,
  type SessionDto,
  type SessionStatus,
} from "@/domain/sessions";
import type { Tables } from "@/lib/supabase/database.types";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { SessionUser } from "./auth/session";
import { ApiError } from "./http";
import { getPreferences } from "./learner";
import { enforceRateLimit } from "./rate-limit";

type SessionRow = Pick<
  Tables<"learning_sessions">,
  | "id"
  | "kind"
  | "mode"
  | "level"
  | "status"
  | "material_id"
  | "topic"
  | "focus_rule_key"
  | "started_at"
  | "ended_at"
  | "duration_seconds"
>;

const SESSION_COLUMNS =
  "id, kind, mode, level, status, material_id, topic, focus_rule_key, started_at, ended_at, duration_seconds";

export function toSessionDto(row: SessionRow): SessionDto {
  return {
    id: row.id,
    kind: row.kind,
    mode: row.mode,
    level: row.level,
    status: row.status,
    materialId: row.material_id,
    topic: row.topic,
    focusRuleKey: row.focus_rule_key ?? null,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    durationSeconds: row.duration_seconds,
  };
}

/** Creates a session for an onboarded learner (rate-limited). */
export async function createLearningSession(
  user: SessionUser,
  level: NonNullable<Tables<"profiles">["current_level"]>,
  input: CreateSessionInput,
): Promise<SessionDto> {
  const supabase = await createSupabaseServerClient();
  await enforceRateLimit(supabase, "createSession");

  if (input.materialId) {
    // RLS only returns published materials.
    const { data: material, error } = await supabase
      .from("learning_materials")
      .select("id, kind")
      .eq("id", input.materialId)
      .maybeSingle();
    if (error) throw error;
    if (!material || (material.kind !== "speaking_topic" && material.kind !== "grammar_lesson")) {
      throw new ApiError("NOT_FOUND", "This lesson is not available.");
    }
  }

  const preferences = await getPreferences(user);
  // A placement conversation never teaches or corrects, so it always runs in examiner mode.
  const mode =
    input.kind === "placement"
      ? "examiner"
      : (input.mode ?? preferences?.teacher_mode ?? "friendly");

  const { data, error } = await supabase
    .from("learning_sessions")
    .insert({
      user_id: user.id,
      kind: input.kind,
      mode,
      level,
      material_id: input.materialId ?? null,
      topic: input.topic ?? null,
      focus_rule_key: input.focusRuleKey ?? null,
    })
    .select(SESSION_COLUMNS)
    .single();
  if (error) throw error;
  return toSessionDto(data);
}

export async function getOwnSession(user: SessionUser, sessionId: string): Promise<SessionRow> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("learning_sessions")
    .select(SESSION_COLUMNS)
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new ApiError("NOT_FOUND", "Session not found.");
  return data;
}

/**
 * Moves a session to `to`. Idempotent when already there; otherwise uses an
 * optimistic-concurrency update (`status = current`) so concurrent requests
 * cannot apply two transitions.
 */
export async function transitionSession(
  user: SessionUser,
  sessionId: string,
  to: Extract<SessionStatus, "active" | "completed" | "abandoned" | "failed">,
  now: Date = new Date(),
): Promise<SessionDto> {
  const current = await getOwnSession(user, sessionId);
  if (current.status === to) return toSessionDto(current);
  if (!canTransition(current.status, to)) {
    throw new ApiError("INVALID_STATE", `A ${current.status} session cannot become ${to}.`, {
      details: { status: current.status },
    });
  }

  const nowIso = now.toISOString();
  const patch =
    to === "active"
      ? { status: to, started_at: nowIso }
      : {
          status: to,
          ended_at: nowIso,
          duration_seconds: computeDurationSeconds(current.started_at, now),
        };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("learning_sessions")
    .update(patch)
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .eq("status", current.status)
    .select(SESSION_COLUMNS)
    .maybeSingle();
  if (error) throw error;
  if (!data) {
    throw new ApiError(
      "INVALID_STATE",
      "This session was updated elsewhere. Reload and try again.",
    );
  }
  return toSessionDto(data);
}
