import { describe, expect, it } from "vitest";

import { preferencesSchema, toPreferencesRow } from "./preferences";

const valid = {
  teacherMode: "strict",
  supportLanguage: "en",
  speechSpeed: 0.9,
  subtitlesEnabled: true,
  pauseNudgeSeconds: 8,
  pauseHelpSeconds: 20,
  storeTranscripts: false,
  cameraAnalysisEnabled: false,
  dataRetentionDays: 30,
} as const;

describe("preferences", () => {
  it("maps to database columns", () => {
    expect(toPreferencesRow(preferencesSchema.parse(valid))).toEqual({
      teacher_mode: "strict",
      support_language: "en",
      speech_speed: 0.9,
      subtitles_enabled: true,
      pause_nudge_seconds: 8,
      pause_help_seconds: 20,
      store_transcripts: false,
      camera_analysis_enabled: false,
      data_retention_days: 30,
    });
  });

  it("requires help to come after the first nudge", () => {
    const result = preferencesSchema.safeParse({
      ...valid,
      pauseNudgeSeconds: 15,
      pauseHelpSeconds: 15,
    });
    expect(result.success).toBe(false);
  });

  it("rejects retention below the database minimum and allows keeping forever", () => {
    expect(preferencesSchema.safeParse({ ...valid, dataRetentionDays: 3 }).success).toBe(false);
    expect(preferencesSchema.safeParse({ ...valid, dataRetentionDays: null }).success).toBe(true);
  });
});
