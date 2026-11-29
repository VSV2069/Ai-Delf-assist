import { z } from "zod";

import { visionSummarySchema } from "./vision";

const ms = z
  .int()
  .min(0)
  .max(24 * 60 * 60 * 1000);

/** Speech metrics measured in the classroom (client clock), stored in `speech_analytics`. */
export const speechMetricsSchema = z.object({
  studentSpeakingMs: ms,
  teacherSpeakingMs: ms,
  studentTurns: z.int().min(0).max(10_000),
  wordsSpoken: z.int().min(0).max(1_000_000),
  wordsPerMinute: z.number().min(0).max(1000).nullable(),
  longPauseCount: z.int().min(0).max(10_000),
  longestPauseMs: ms.nullable(),
  avgResponseLatencyMs: ms.nullable(),
  nudgesGiven: z.int().min(0).max(10_000),
  /** On-device camera observations; stored only with the learner's consent, never for exams. */
  visionObservations: visionSummarySchema.nullable().optional(),
});

export type SpeechMetricsInput = z.infer<typeof speechMetricsSchema>;
