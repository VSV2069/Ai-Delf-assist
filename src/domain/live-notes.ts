import { z } from "zod";

/**
 * Body of POST /api/sessions/:id/analyze-turn. Only turns with known
 * recognition confidence are sent, so the spans are required (possibly empty).
 * The text is analysed once and never stored.
 */
export const analyzeTurnRequestSchema = z.object({
  text: z.string().trim().min(1).max(2000),
  lowConfidenceSpans: z.array(z.object({ start: z.int().min(0), end: z.int().min(0) })).max(200),
  previousTeacherText: z.string().trim().max(1000).optional(),
});
export type AnalyzeTurnRequest = z.infer<typeof analyzeTurnRequestSchema>;
