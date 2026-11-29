import { z } from "zod";

/** Body of POST /api/learn/writing: the learner's text, analysed once and never stored. */
export const writingRequestSchema = z.object({
  slug: z
    .string()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    .max(120),
  text: z.string().trim().min(1).max(5000),
});
export type WritingRequest = z.infer<typeof writingRequestSchema>;
