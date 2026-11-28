import { z } from "zod";

import { CEFR_LEVELS, cefrRank, type CefrLevel } from "./cefr";
import {
  CONVERSATION_STYLES,
  LEARNING_INTENSITIES,
  LEARNING_INTENSITY_INFO,
  LEARNING_OBJECTIVES,
  MAIN_DIFFICULTIES,
  type LearningIntensity,
  type LearningObjective,
} from "./learning";

/** Learning profile collected by onboarding and edited in Settings. */
export const learningProfileSchema = z
  .object({
    currentLevel: z.enum(CEFR_LEVELS, { error: "Choose your current level." }),
    targetLevel: z.enum(CEFR_LEVELS, { error: "Choose the level you want to reach." }),
    objective: z.enum(LEARNING_OBJECTIVES, { error: "Choose your main goal." }),
    intensity: z.enum(LEARNING_INTENSITIES, { error: "Choose how much you want to practise." }),
    mainDifficulty: z.enum(MAIN_DIFFICULTIES, { error: "Choose what you find hardest." }),
    conversationStyle: z.enum(CONVERSATION_STYLES, { error: "Choose a conversation style." }),
    targetExamDate: z.iso.date({ error: "Use a valid date." }).optional(),
  })
  .refine((profile) => cefrRank(profile.targetLevel) >= cefrRank(profile.currentLevel), {
    path: ["targetLevel"],
    message: "Your target can’t be below your current level.",
  })
  .refine(
    (profile) => !profile.targetExamDate || profile.targetExamDate >= isoDateDaysFromToday(-1),
    { path: ["targetExamDate"], message: "Choose a date in the future." },
  );

export type LearningProfileInput = z.input<typeof learningProfileSchema>;
export type LearningProfile = z.output<typeof learningProfileSchema>;

/** YYYY-MM-DD for today ± `days`, in UTC (matches the database check). */
export function isoDateDaysFromToday(days: number, now: Date = new Date()): string {
  const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days));
  return date.toISOString().slice(0, 10);
}

export function weeklyMinutesFor(intensity: LearningIntensity): number {
  return LEARNING_INTENSITY_INFO[intensity].minutesPerWeek;
}

/** A sensible default target: one level up (C2 stays C2). */
export function suggestedTargetLevel(current: CefrLevel): CefrLevel {
  return CEFR_LEVELS[Math.min(cefrRank(current) + 1, CEFR_LEVELS.length - 1)]!;
}

export function isExamObjective(objective: LearningObjective): boolean {
  return objective === "delf_exam" || objective === "dalf_exam";
}

/**
 * Hint when the chosen exam family and target level disagree
 * (DELF covers A1–B2, DALF covers C1–C2).
 */
export function examFamilyHint(objective: LearningObjective, target: CefrLevel): string | null {
  const proficient = target === "C1" || target === "C2";
  if (objective === "delf_exam" && proficient) {
    return `For ${target}, the diploma is the DALF ${target} rather than the DELF.`;
  }
  if (objective === "dalf_exam" && !proficient) {
    return `For ${target}, the diploma is the DELF ${target}; the DALF starts at C1.`;
  }
  return null;
}

/** Arguments for the complete_onboarding() database function. */
export function toOnboardingRpcArgs(profile: LearningProfile) {
  return {
    p_current_level: profile.currentLevel,
    p_target_level: profile.targetLevel,
    p_objective: profile.objective,
    p_intensity: profile.intensity,
    p_main_difficulty: profile.mainDifficulty,
    p_conversation_style: profile.conversationStyle,
    p_weekly_minutes_goal: weeklyMinutesFor(profile.intensity),
    ...(profile.targetExamDate ? { p_target_exam_date: profile.targetExamDate } : {}),
  };
}
