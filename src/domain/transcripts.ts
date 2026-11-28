import { z } from "zod";

/** Largest batch accepted by POST /api/sessions/:id/messages. */
export const MAX_MESSAGES_PER_BATCH = 50;

export const transcriptMessageSchema = z
  .object({
    /** Provider conversation item id — the idempotency key. */
    providerItemId: z.string().min(1).max(128),
    role: z.enum(["student", "teacher"]),
    content: z.string().trim().min(1).max(8000),
    sequence: z.int().min(0).max(100_000),
    offsetMs: z.int().min(0).nullable().optional(),
    durationMs: z.int().min(0).nullable().optional(),
    /** Mean ASR token probability; null = unknown. Learner turns only. */
    confidence: z.number().min(0).max(1).nullable().optional(),
    lowConfidenceSpans: z
      .array(
        z.object({
          start: z.int().min(0),
          end: z.int().min(0),
          confidence: z.number().min(0).max(1),
        }),
      )
      .max(500)
      .nullable()
      .optional(),
  })
  .refine((message) => message.role === "student" || message.confidence == null, {
    message: "Only learner turns carry transcription confidence.",
    path: ["confidence"],
  });

export const transcriptBatchSchema = z.object({
  messages: z.array(transcriptMessageSchema).min(1).max(MAX_MESSAGES_PER_BATCH),
});

export type TranscriptMessage = z.infer<typeof transcriptMessageSchema>;
export type TranscriptBatch = z.infer<typeof transcriptBatchSchema>;

export interface TranscriptBatchResult {
  /** False when the learner turned transcript storage off: nothing was written. */
  storageEnabled: boolean;
  stored: number;
}
