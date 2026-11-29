import { z } from "zod";

/**
 * Stored camera observations (speech_analytics.vision_observations): aggregate
 * shares only, measured on the learner's device, stored only with consent.
 * Never frames, landmarks or anything about feelings or personality.
 */
export const VISION_VERSION = 1;

/** What may be stored (aggregate shares only, with consent). */
export const visionSummarySchema = z.object({
  version: z.literal(VISION_VERSION),
  measuredSeconds: z
    .int()
    .min(0)
    .max(24 * 3600),
  /** Percentages, 0–100, rounded. */
  inFramePercent: z.int().min(0).max(100),
  partlyOutPercent: z.int().min(0).max(100),
  awayFromScreenPercent: z.int().min(0).max(100),
  /** Null when there were too few speaking samples to say. */
  mouthMovementWhileSpeakingPercent: z.int().min(0).max(100).nullable(),
});
export type VisionSummary = z.infer<typeof visionSummarySchema>;
