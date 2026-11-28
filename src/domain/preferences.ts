import { z } from "zod";

import { SUPPORT_LANGUAGES, TEACHER_MODES } from "./learning";

/** Choices offered in Settings (database checks allow a wider range). */
export const SPEECH_SPEED_OPTIONS = [
  { value: 0.75, label: "Slower (0.75×)" },
  { value: 0.9, label: "Slightly slower (0.9×)" },
  { value: 1, label: "Natural (1×)" },
  { value: 1.1, label: "Slightly faster (1.1×)" },
  { value: 1.25, label: "Faster (1.25×)" },
] as const;

export const PAUSE_NUDGE_OPTIONS = [5, 8, 12, 15] as const;
export const PAUSE_HELP_OPTIONS = [15, 20, 30, 45] as const;

export const RETENTION_OPTIONS = [
  { value: null, label: "Keep until I delete them" },
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
  { value: 365, label: "1 year" },
] as const;

export const SUPPORT_LANGUAGE_LABELS = { en: "English", fr: "French only" } as const;

export const preferencesSchema = z
  .object({
    teacherMode: z.enum(TEACHER_MODES),
    supportLanguage: z.enum(SUPPORT_LANGUAGES),
    speechSpeed: z.number().min(0.5).max(1.5),
    subtitlesEnabled: z.boolean(),
    pauseNudgeSeconds: z.number().int().min(3).max(60),
    pauseHelpSeconds: z.number().int().min(5).max(120),
    storeTranscripts: z.boolean(),
    cameraAnalysisEnabled: z.boolean(),
    dataRetentionDays: z.number().int().min(7).max(3650).nullable(),
  })
  .refine((prefs) => prefs.pauseHelpSeconds > prefs.pauseNudgeSeconds, {
    path: ["pauseHelpSeconds"],
    message: "Offer help later than the first gentle nudge.",
  });

export type PreferencesInput = z.input<typeof preferencesSchema>;

/** camelCase preferences → user_preferences columns. */
export function toPreferencesRow(prefs: z.output<typeof preferencesSchema>) {
  return {
    teacher_mode: prefs.teacherMode,
    support_language: prefs.supportLanguage,
    speech_speed: prefs.speechSpeed,
    subtitles_enabled: prefs.subtitlesEnabled,
    pause_nudge_seconds: prefs.pauseNudgeSeconds,
    pause_help_seconds: prefs.pauseHelpSeconds,
    store_transcripts: prefs.storeTranscripts,
    camera_analysis_enabled: prefs.cameraAnalysisEnabled,
    data_retention_days: prefs.dataRetentionDays,
  };
}

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, "Tell us your name.")
  .max(80, "Use at most 80 characters.");

/** Exact phrase a learner types to confirm destructive actions. */
export const DELETE_CONFIRMATION = "DELETE";
