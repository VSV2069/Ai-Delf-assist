import { z } from "zod";

import { isLanguageRuleKey } from "./language-rules";

import { TEACHER_MODES } from "./learning";

export type SessionStatus = "created" | "active" | "completed" | "abandoned" | "failed";
export type SessionKind = "lesson" | "practice" | "exam" | "placement";

/** Allowed status transitions (exam sessions use the same machine). */
export const SESSION_TRANSITIONS: Record<SessionStatus, readonly SessionStatus[]> = {
  created: ["active", "abandoned", "failed"],
  active: ["completed", "abandoned", "failed"],
  completed: [],
  abandoned: [],
  failed: [],
};

export function canTransition(from: SessionStatus, to: SessionStatus): boolean {
  return SESSION_TRANSITIONS[from].includes(to);
}

/** Longest session we accept (3 h); longer means a tab was left open. */
export const MAX_SESSION_SECONDS = 3 * 60 * 60;

/** Server-computed duration in whole seconds, clamped to [0, MAX_SESSION_SECONDS]. */
export function computeDurationSeconds(startedAt: string | null, endedAt: Date): number | null {
  if (!startedAt) return null;
  const seconds = Math.round((endedAt.getTime() - Date.parse(startedAt)) / 1000);
  if (!Number.isFinite(seconds)) return null;
  return Math.min(MAX_SESSION_SECONDS, Math.max(0, seconds));
}

/** Body of POST /api/sessions. Exam sessions are created by the exam API. */
export const createSessionSchema = z
  .object({
    kind: z.enum(["lesson", "practice", "placement"]),
    materialId: z.uuid().optional(),
    topic: z.string().trim().min(1).max(120).optional(),
    mode: z.enum(TEACHER_MODES).optional(),
    /** Targeted practice: a rule key from the controlled vocabulary (practice only). */
    focusRuleKey: z.string().refine(isLanguageRuleKey, "Unknown language rule.").optional(),
  })
  .refine((body) => !(body.materialId && body.topic), {
    message: "Choose a lesson or a free topic, not both.",
    path: ["topic"],
  })
  .refine(
    (body) => !body.focusRuleKey || (body.kind === "practice" && !body.materialId && !body.topic),
    { message: "A focused practice is a conversation on its own.", path: ["focusRuleKey"] },
  );

export type CreateSessionInput = z.infer<typeof createSessionSchema>;

/** Public session shape returned by the API. */
export interface SessionDto {
  id: string;
  kind: SessionKind;
  mode: (typeof TEACHER_MODES)[number];
  level: string;
  status: SessionStatus;
  materialId: string | null;
  topic: string | null;
  /** Rule a targeted practice works on (null otherwise). */
  focusRuleKey: string | null;
  startedAt: string | null;
  endedAt: string | null;
  durationSeconds: number | null;
}
